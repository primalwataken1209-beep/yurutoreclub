#!/bin/bash
# Stops the pf log capture and writes what was dropped while the simulators ran. Usage: sudo bash network-report.sh <report dir>
# A count of 0 means "nothing logged on the blocked addresses", not "no traffic at all".
set -uo pipefail
out=$1
mkdir -p "$out"
[[ -f "$out/tcpdump.pid" ]] || { echo "no capture was started" > "$out/network-report.txt"; exit 0; }
kill "$(cat "$out/tcpdump.pid")" 2>/dev/null || true
sleep 1
tcpdump -n -e -tttt -r "$out/pflog.pcap" > "$out/pflog.txt" 2>/dev/null || true
total=$(wc -l < "$out/pflog.txt" | tr -d ' ')
before=$(cat "$out/logged-before-capture.txt" 2>/dev/null || echo 0)
{
  echo "blocked names: $(tr '\n' ' ' < "$out/blocked-names.txt")"
  echo "blocked addresses: $(tr '\n' ' ' < "$out/blocked-addresses.txt")"
  echo "dropped packets logged during the block checks: $before"
  echo "block check: $(grep '^result=' "$out/block-check.txt" 2>/dev/null || echo 'result=missing')"
  echo "dropped packets logged during the capture: $((total-before))"
  echo "by destination during the capture:"
  # pflog lines read "... > <dst>.<port>: ..."; strip the port to group by address.
  tail -n +"$((before+1))" "$out/pflog.txt" | sed -nE 's/.* > ([0-9a-f.:]+)\.[0-9]+: .*/\1/p' | sort | uniq -c | sed 's/^/  /'
} | tee "$out/network-report.txt"
rm -f "$out/pflog.pcap"
