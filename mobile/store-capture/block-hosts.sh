#!/bin/bash
# Blocks the hosts the capture build may contact, on the runner (the iOS Simulator uses the Mac's network), and checks it.
# Usage: sudo bash block-hosts.sh <hosts.txt> <report dir>
# Two layers: /etc/hosts sends the names to non-routed sink addresses, and pf drops and logs packets to the sinks and to the
# addresses the names had when this ran. Neither layer is proof of a complete block (addresses can change, other names can
# exist); the report records exactly what was blocked and every logged attempt.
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

# Checks: by name (must resolve to the sink) and by the real addresses (must be dropped). TCP connect only, no request is sent.
checks=0
for h in "${names[@]}"; do
  resolved=$(dscacheutil -q host -a name "$h" | awk '/^ip_address:/{print $2}' | sort -u | tr '\n' ' ')
  echo "$h -> $resolved" >> "$out/resolve-after-block.txt"
  [[ "$resolved" == "$SINK4 " ]] || { echo "name not sent to the sink: $h ($resolved)" >&2; exit 1; }
  if nc -z -G 5 "$h" 443; then echo "connected to $h" >&2; exit 1; fi
  checks=$((checks+1))
done
for ip in "${v4[@]}"; do
  [[ "$ip" == "$SINK4" ]] && continue
  if nc -z -G 5 "$ip" 443; then echo "connected to $ip" >&2; exit 1; fi
  checks=$((checks+1))
done
sleep 2
logged=$(tcpdump -n -r "$out/pflog.pcap" 2>/dev/null | wc -l | tr -d ' ')
echo "checks=$checks logged_after_checks=$logged" | tee "$out/block-check.txt"
(( logged >= checks )) || { echo "pf did not log the checks" >&2; exit 1; }
echo "$logged" > "$out/logged-before-capture.txt"
