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

# Checks. TCP connect only (no request is sent). Each attempt must fail AND add a pf drop logged for that exact destination;
# a total count is not used as proof. Results go to block-check.txt, one line per check; the capture step requires result=passed.
report="$out/block-check.txt"
: > "$report"
bad() { echo "FAIL $*" | tee -a "$report" >&2; echo "result=failed" >> "$report"; exit 1; }
drops_to() { sleep 2; tcpdump -n -r "$out/pflog.pcap" "dst host $1" 2>/dev/null | wc -l | tr -d ' '; }
attempt() { # attempt <nc family flag> <target to connect> <address the drop must be logged for> <label>
  local before after
  before=$(drops_to "$3")
  if nc "$1" -z -G 5 "$2" 443; then bad "connected: $4"; fi
  after=$(drops_to "$3")
  (( after > before )) || bad "no pf drop logged for $3: $4"
  echo "ok $4 -> dropped at $3 (logged $before -> $after)" >> "$report"
}
# IPv6 must be checked like IPv4. Without an IPv6 default route the IPv6 block cannot be shown (a missing default route does not
# prove that no route exists to each destination), so the check fails and the capture does not start.
if route -n get -inet6 default >/dev/null 2>&1; then ipv6=yes; else ipv6=no; fi
echo "ipv6_default_route=$ipv6" >> "$report"
[[ $ipv6 == yes ]] || bad "IPv6 block cannot be checked on this runner (no IPv6 default route); capture not started"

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
  attempt -6 "$ip" "$ip" "address $ip"
done
echo "result=passed" >> "$report"
cat "$report"
tcpdump -n -r "$out/pflog.pcap" 2>/dev/null | wc -l | tr -d ' ' > "$out/logged-before-capture.txt"
