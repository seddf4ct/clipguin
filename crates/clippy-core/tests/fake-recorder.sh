#!/bin/sh
# Stands in for gpu-screen-recorder: SIGUSR1 saves a file and prints its path.
for out; do :; done
trap 'echo clip > "$out/Replay.mp4"; echo "$out/Replay.mp4"' USR1
trap 'touch "$out/stopped"; exit 0' INT
touch "$out/ready"
until [ -e "$out/crash" ]; do sleep 0.02; done
echo "portal denied" >&2
exit 1
