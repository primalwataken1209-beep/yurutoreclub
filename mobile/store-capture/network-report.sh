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
  echo "dropped packets logged during the capture: $((total-before))"
} | tee "$out/network-report.txt"
rm -f "$out/pflog.pcap"
