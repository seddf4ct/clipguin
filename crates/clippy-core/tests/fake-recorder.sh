#!/bin/sh
# Stands in for gpu-screen-recorder: SIGUSR1 saves a file and prints its path,
# unless a file named mute exists.
for out; do :; done
case "$out" in *.png)
  [ -e "${out%/*}/crash" ] && { echo "portal denied" >&2; exit 1; }
  echo png > "$out"; exit
esac
trap '[ -e "$out/mute" ] || { echo clip > "$out/Replay.mp4"; echo "$out/Replay.mp4"; }' USR1
trap 'touch "$out/stopped"; exit 0' INT
touch "$out/ready"
until [ -e "$out/crash" ]; do sleep 0.02; done
echo "portal denied" >&2
exit 1
