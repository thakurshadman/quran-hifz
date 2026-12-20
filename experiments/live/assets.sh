set -eu
mkdir -p public
node -p "require('./assets.json').map(a=>a.sha256+' '+a.path).join('\n')" | while read -r hash file; do
  target="public/$file"
  mkdir -p "$(dirname "$target")"
  if ! echo "$hash  $target" | sha256sum -c --status 2>/dev/null; then
    curl --retry 2 -fsSL "https://tilawa.dev/v3/$file" -o "$target"
    echo "$hash  $target" | sha256sum -c -
  fi
done
cp node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.{mjs,wasm} public/
cat node_modules/@tilawa/core/{LICENSE,NOTICE.md} node_modules/onnxruntime-web/README.md > public/NOTICE.txt
rustc --crate-type cdylib --target wasm32-unknown-unknown -C strip=symbols -O policy.rs -o public/policy.wasm
