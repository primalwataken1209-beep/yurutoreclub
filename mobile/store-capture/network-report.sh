#!/bin/bash
# Stops the pf log capture and writes what was dropped, split by phase. Usage: sudo bash network-report.sh <report dir> <marker dir>
# <marker dir> holds capture-started / capture-finished, written by the capture step. Without capture-started the capture did
# not start, and every logged drop belongs to the block checks (run 47535374094 showed "during the capture: 5" for a capture
# that never ran, because a missing baseline was read as 0). A count of 0 means "nothing logged on the blocked addresses",
# not "no traffic at all".
set -uo pipefail
out=$1
markers=$2
mkdir -p "$out"
[[ -f "$out/tcpdump.pid" ]] || { echo "capture: not started (the block step did not start the pf log)" | tee "$out/network-report.txt"; exit 0; }
kill "$(cat "$out/tcpdump.pid")" 2>/dev/null || true
sleep 1
tcpdump -n -e -tttt -r "$out/pflog.pcap" > "$out/pflog.txt" 2>/dev/null || true
total=$(wc -l < "$out/pflog.txt" | tr -d ' ')
by_dest() { sed -nE 's/.* > ([0-9a-f.:]+)\.[0-9]+: .*/\1/p' | sort | uniq -c | sed 's/^/  /'; }
block=$(grep '^result=' "$out/block-check.txt" 2>/dev/null || echo 'result=missing')
if [[ -f "$markers/capture-started" ]]; then
  if [[ -f "$markers/capture-finished" ]]; then capture="started $(cat "$markers/capture-started"), finished $(cat "$markers/capture-finished")"
  else capture="started $(cat "$markers/capture-started"), not finished (failed or cancelled)"; fi
else capture="not started"; fi
{
  echo "blocked names: $(tr '\n' ' ' < "$out/blocked-names.txt" 2>/dev/null)"
  echo "blocked addresses: $(tr '\n' ' ' < "$out/blocked-addresses.txt" 2>/dev/null)"
  echo "block check: $block"
  echo "capture: $capture"
  if [[ "$capture" == "not started" ]]; then
    echo "dropped packets logged (block checks only; no capture ran): $total"
    echo "by destination:"; by_dest < "$out/pflog.txt"
    echo "dropped packets logged during the capture: not applicable (capture not started)"
  elif [[ -f "$out/logged-before-capture.txt" ]]; then
    before=$(cat "$out/logged-before-capture.txt")
    echo "dropped packets logged during the block checks: $before"
    echo "by destination:"; head -n "$before" "$out/pflog.txt" | by_dest
    echo "dropped packets logged during and after the capture: $((total-before))"
    echo "by destination:"; tail -n +"$((before+1))" "$out/pflog.txt" | by_dest
  else
    echo "dropped packets logged: $total (the split by phase is unknown: no baseline although the capture started)"
    echo "by destination:"; by_dest < "$out/pflog.txt"
  fi
} | tee "$out/network-report.txt"
rm -f "$out/pflog.pcap"
