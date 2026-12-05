#!/bin/bash
# Blocks the hosts the capture build may contact, on the runner (the iOS Simulator uses the Mac's network), and checks it.
# Usage: sudo bash block-hosts.sh <hosts.txt> <report dir> <node binary> <check-ipv6.cjs>   (sudo drops the PATH entry for node)
# Two layers: /etc/hosts sends the names to non-routed sink addresses, and pf drops and logs packets to the sinks and to the
# addresses the names had when this ran. Neither layer is proof of a complete block (addresses can change, other names can
# exist); the report records exactly what was blocked and, per check, the attempt and its evidence.
set -euo pipefail
hosts_file=$1
out=$2
NODE=$3
CHECK6=$4
[[ -x "$NODE" && -f "$CHECK6" ]] || { echo "node or check-ipv6.cjs missing" >&2; exit 1; }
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

# Checks. TCP connect only (no request is sent). A check passes only with evidence for that exact destination:
#   (a) nc fails AND a pf drop is logged for the destination, or
#   (b) IPv6 only, and only when the runner has no IPv6 address usable as a source (link-local and ::1 excepted, checked from
#       ifconfig): nc fails with an error given before any packet is sent (no source address, no route, no AAAA for the name).
#       Time-outs and refusals never count. The state (b) relies on is checked again before and after the capture.
# A total log count is not used as proof. One line per check in block-check.txt; the capture step requires result=passed.
report="$out/block-check.txt"
: > "$report"
bad() { echo "FAIL $*" | tee -a "$report" >&2; echo "result=failed" >> "$report"; diag failure || true; exit 1; }
drops_to() { sleep 2; tcpdump -n -r "$out/pflog.pcap" "dst host $1" 2>/dev/null | wc -l | tr -d ' '; }
diag before-checks > /dev/null
ifconfig -a | "$NODE" "$CHECK6" addresses > "$out/ipv6-source-addresses.txt"
if [[ -s "$out/ipv6-source-addresses.txt" ]]; then ipv6_mode=pf-log; else ipv6_mode=no-ipv6-source; fi
echo "ipv6_mode=$ipv6_mode" >> "$report"
echo "ipv6_source_addresses=$(tr '\n' ' ' < "$out/ipv6-source-addresses.txt")" >> "$report"
echo "ipv6_default_route=$(route -n get -inet6 default >/dev/null 2>&1 && echo yes || echo no) (recorded only)" >> "$report"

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
  if (( after > before )); then echo "ok $4 -> dropped and logged at $3" >> "$report"; return; fi
  if [[ "$1" == -6 && $ipv6_mode == no-ipv6-source ]] && "$NODE" "$CHECK6" local-refusal "$code" "$err"; then
    echo "ok $4 -> refused on the runner before sending (no IPv6 source address)" >> "$report"; return
  fi
  bad "no pf drop logged for $3: $4"
}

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
  attempt -6 "$ip" "$ip" "address $ip"   # includes the IPv6 sink itself
done
echo "result=passed" >> "$report"
cat "$report"
tcpdump -n -r "$out/pflog.pcap" 2>/dev/null | wc -l | tr -d ' ' > "$out/logged-before-capture.txt"

