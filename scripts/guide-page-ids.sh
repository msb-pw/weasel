#!/bin/sh
# Names the identifiers a guide page puts in backticks that the source does not hold.
# usage: scripts/guide-page-ids.sh <page.md> <dir-or-file>...
# e.g.   scripts/guide-page-ids.sh docs/guide/content/reference/02-foundations/06-storage.md packages/storage/src
# Words of four letters or more are checked as whole words; prose words in backticks show up as MISSING too.
if [ "$1" = "-h" ] || [ "$1" = "--help" ] || [ $# -lt 2 ]; then
  sed -n '2,5p' "$0" | sed 's/^# //'
  [ $# -ge 2 ] || [ "$1" = "-h" ] || [ "$1" = "--help" ] || exit 2
  exit 0
fi
page=$1; shift
grep -o '`[^`]*`' "$page" | tr -d '`' | grep -oE '[A-Za-z_][A-Za-z0-9_]{3,}' | sort -u | while read -r id; do
  grep -rqw -- "$id" "$@" || echo "MISSING $id"
done
