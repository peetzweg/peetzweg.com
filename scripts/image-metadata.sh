#!/bin/sh
# Keeps photos from leaking where and when they were taken.
#
#   scripts/image-metadata.sh strip [path...]   remove EXIF/XMP/IPTC (GPS, capture time, device)
#   scripts/image-metadata.sh check [path...]   list files that still carry any, exit 1 if there are
#
# Paths are files or directories (searched recursively); the default is the whole repo. Images keep
# their ICC colour profile and their pixels. Videos are only checked for GPS, as their remaining
# tags are encoder names. Needs exiftool (`brew install exiftool`, `apk add exiftool`).
set -eu

mode=${1:-}
[ $# -gt 0 ] && shift
[ $# -eq 0 ] && set -- .

if ! command -v exiftool >/dev/null 2>&1; then
  echo "image-metadata: exiftool is missing (brew install exiftool)" >&2
  exit 2
fi

images='-ext jpg -ext jpeg -ext png -ext webp -ext gif -ext avif -ext heic -ext heif -ext tif -ext tiff'
videos='-ext mp4 -ext mov -ext m4v -ext webm'
skip='-i node_modules -i .output -i dist -i .git'
gps='$GPSLatitude or $GPSPosition or $GPSCoordinates or $Keys:GPSCoordinates or $UserData:GPSCoordinates'

case $mode in
  strip)
    # shellcheck disable=SC2086
    exiftool -q -q -r $skip $images -overwrite_original -all= -tagsfromfile @ -icc_profile "$@" || true
    # shellcheck disable=SC2086
    exiftool -q -q -r $skip $videos -if "$gps" -overwrite_original -all= "$@" || true
    exec "$0" check "$@"
    ;;
  check)
    # shellcheck disable=SC2086
    found=$(
      exiftool -q -q -r $skip $images -if "\$EXIF:all or \$XMP:all or \$IPTC:all or \$MakerNotes:all or $gps" -p '$Directory/$FileName' "$@" || true
      exiftool -q -q -r $skip $videos -if "$gps" -p '$Directory/$FileName' "$@" || true
    )
    if [ -n "$found" ]; then
      echo "image-metadata: these files carry metadata (location, capture time or device):" >&2
      echo "$found" | sed 's/^/  /' >&2
      echo "Run: sh scripts/image-metadata.sh strip <file...>" >&2
      exit 1
    fi
    ;;
  *)
    echo "usage: $0 strip|check [path...]" >&2
    exit 2
    ;;
esac
