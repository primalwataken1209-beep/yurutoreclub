#!/bin/bash
# Blocks the hosts the capture build may contact, on the runner (the iOS Simulator uses the Mac's network), and checks it.
# Usage: sudo bash block-hosts.sh <hosts.txt> <report dir>
# Two layers: /etc/hosts sends the names to non-routed sink addresses, and pf drops and logs packets to the sinks and to the
# addresses the names had when this ran. Neither layer is proof of a complete block (addresses can change, other names can
# exist); the report records exactly what was blocked and, per check, the attempt and the drop logged for its destination.
set -euo pipefail
hosts_file=$1
out=$2
mkdir -p "$out"
SINK4=192.0.2.1   # TEST-NET-1 (RFC 5737), never routed
SINK6=100::1      # discard-only prefix (RFC 6666)
cp /etc/hosts "$out/etc-hosts.before"
cp /etc/pf.conf "$out/pf.conf.system"

v4=("$SINK4"); v6=("$SINK6"); names=()
while IFS= read -r h; do
  [[ -z "$h" ]] && continue
  [[ "$h" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ ]] || { echo "unexpected host name: $h" >&2; exit 1; }
  names+=("$h")
  while IFS= read -r ip; do [[ "$ip" =~ ^[0-9]+(\.[0-9]+){3}$ ]] && v4+=("$ip"); done < <(dig +short A "$h")
  while IFS= read -r ip; do [[ "$ip" =~ ^[0-9a-f:]+$ && "$ip" == *:* ]] && v6+=("$ip"); done < <(dig +short AAAA "$h")
done < "$hosts_file"
(( ${#names[@]} > 0 )) || { echo "no hosts to block" >&2; exit 1; }
printf '%s\n' "${names[@]}" > "$out/blocked-names.txt"
printf '%s\n' "${v4[@]}" "${v6[@]}" | sort -u > "$out/blocked-addresses.txt"

for h in "${names[@]}"; do printf '%s %s\n%s %s\n' "$SINK4" "$h" "$SINK6" "$h" >> /etc/hosts; done
dscacheutil -flushcache
killall -HUP mDNSResponder || true

join() { local IFS=,; echo "$*"; }
{
  cat /etc/pf.conf
  echo "block drop out log quick inet from any to { $(join "${v4[@]}") }"
  echo "block drop out log quick inet6 from any to { $(join "${v6[@]}") }"
} > "$out/pf.conf.capture"
ifconfig pflog0 create 2>/dev/null || true
nohup tcpdump -U -n -e -tttt -i pflog0 -w "$out/pflog.pcap" > "$out/tcpdump.log" 2>&1 &
echo $! > "$out/tcpdump.pid"
sleep 2
pfctl -f "$out/pf.conf.capture"
pfctl -E 2>&1 | tee "$out/pfctl-enable.txt"
pfctl -sr > "$out/pf-rules-loaded.txt"
grep -q 'block drop out log quick inet ' "$out/pf-rules-loaded.txt"
grep -q 'block drop out log quick inet6 ' "$out/pf-rules-loaded.txt"

# Diagnostics: the network state is written before the checks and again at any failure, and printed to the job log
# (run 47535374094 stopped at the IPv6 check with no detail). Nothing here is secret: runner addresses, routes, pf counters.
diag() { # diag <tag>
  local f="$out/diag-$1.txt"
  {
    echo "== $1 $(date -u +%FT%TZ)"
    echo "-- ifconfig -a"; ifconfig -a
    echo "-- netstat -rn -f inet6"; netstat -rn -f inet6 || true
    echo "-- route -n get -inet6 default"; route -n get -inet6 default 2>&1 || true
    echo "-- route -n get -inet6 $SINK6"; route -n get -inet6 "$SINK6" 2>&1 || true
    echo "-- pfctl -s info"; pfctl -s info 2>&1 || true
    echo "-- pfctl -vv -s rules"; pfctl -vv -s rules 2>&1 || true
    echo "-- tcpdump on pflog0 alive: $(kill -0 "$(cat "$out/tcpdump.pid")" 2>/dev/null && echo yes || echo no)"
    echo "-- tcpdump.log"; cat "$out/tcpdump.log" 2>/dev/null || true
    echo "-- pflog packets so far: $(tcpdump -n -r "$out/pflog.pcap" 2>/dev/null | wc -l | tr -d ' ')"
    echo "-- pflog by destination"; tcpdump -n -r "$out/pflog.pcap" 2>/dev/null | sed -nE 's/.* > ([0-9a-f.:]+)\.[0-9]+: .*/\1/p' | sort | uniq -c || true
  } > "$f" 2>&1
  cat "$f"
}

# Checks. TCP connect only (no request is sent). Each attempt must fail AND add a pf drop logged for that exact destination;
# nothing else counts (no exception for errors that look local). A total log count is not used as proof.
# Results go to block-check.txt, one line per check with the nc exit code and error text; the capture step requires result=passed.
report="$out/block-check.txt"
: > "$report"
bad() { echo "FAIL $*" | tee -a "$report" >&2; echo "result=failed" >> "$report"; diag failure || true; exit 1; }
drops_to() { sleep 2; tcpdump -n -r "$out/pflog.pcap" "dst host $1" 2>/dev/null | wc -l | tr -d ' '; }
diag before-checks > /dev/null
n=0
attempt() { # attempt <-4|-6> <target to connect> <address the drop must be logged for> <label>
  local before after code err
  n=$((n+1)); err="$out/nc-$n.err"
  before=$(drops_to "$3")
  # -v: without it macOS nc prints nothing for a failed connect (run 47535374094 had no nc error text).
  set +e; nc "$1" -v -z -G 5 "$2" 443 2> "$err"; code=$?; set -e
  after=$(drops_to "$3")
  echo "check $n: $4 nc_exit=$code nc_stderr=$(tr '\n' ' ' < "$err") pf_drops_for_$3=$before->$after" >> "$report"
  (( code != 0 )) || bad "connected: $4"
  (( after > before )) || bad "no pf drop logged for $3: $4"
  echo "ok $4 -> dropped and logged at $3" >> "$report"
}
# IPv6. Run 47537104622 showed why the IPv6 check could not pass: the runner has only link-local IPv6 addresses and its IPv6
# default routes are scoped to utun interfaces, so the kernel refuses a packet to 100::1 ("No route to host") before pf sees it.
# (The old gate "route -n get -inet6 default" exits 0 even when it prints "not in table", so it decided nothing; removed.)
# Instead of an outbound route, every blocked IPv6 address is put on lo0 for the whole job. The kernel then sends packets for
# these addresses out on lo0, where the pf rule (it names no interface) must drop and log them, and the check below still needs
# a failed connect AND a logged drop for each address. Even if pf failed, such a packet stays on the runner (local address).
# Each address must route to lo0 before the checks; the same holds during the capture (the aliases are not removed).
for ip in "${v6[@]}"; do
  ifconfig lo0 inet6 "$ip" prefixlen 128 alias || bad "cannot add $ip to lo0"
done
for ip in "${v6[@]}"; do
  r=$(route -n get -inet6 "$ip" 2>&1 || true)
  echo "$ip: $(tr '\n' ' ' <<< "$r")" >> "$out/route-ipv6-sinks.txt"
  grep -Eq '^ *interface: lo0$' <<< "$r" || bad "IPv6 address $ip is not routed to lo0"
done
echo "ipv6_blocked_addresses_on_lo0=$(tr '\n' ' ' <<< "$(printf '%s\n' "${v6[@]}")")" >> "$report"

for h in "${names[@]}"; do
  # Every address the name resolves to must be one of the two sinks; anything else (a real address) fails.
  resolved=$(dscacheutil -q host -a name "$h" | awk '/^ip(v6)?_address:/{print $2}' | sort -u)
  echo "$h -> $(echo "$resolved" | tr '\n' ' ')" >> "$out/resolve-after-block.txt"
  [[ -n "$resolved" ]] || bad "name does not resolve to the sinks: $h"
  while IFS= read -r a; do [[ "$a" == "$SINK4" || "$a" == "$SINK6" ]] || bad "name resolves to $a: $h"; done <<< "$resolved"
  attempt -4 "$h" "$SINK4" "name $h over IPv4"
  attempt -6 "$h" "$SINK6" "name $h over IPv6"
done
for ip in "${v4[@]}"; do
  [[ "$ip" == "$SINK4" ]] && continue
  attempt -4 "$ip" "$ip" "address $ip"
done
for ip in "${v6[@]}"; do
  [[ "$ip" == "$SINK6" ]] && continue
  attempt -6 "$ip" "$ip" "address $ip"   # real IPv6 addresses of the names (none in runs so far), tested on lo0 as above
done
echo "result=passed" >> "$report"
cat "$report"
tcpdump -n -r "$out/pflog.pcap" 2>/dev/null | wc -l | tr -d ' ' > "$out/logged-before-capture.txt"
