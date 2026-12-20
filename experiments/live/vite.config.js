// The tracker uses CPU inference only. Avoid shipping the GPU runtime.
export default {
  worker: {format:"es"},
  resolve: {alias: {'onnxruntime-web/all':'onnxruntime-web/wasm'}},
  build: {reportCompressedSize:false}
}
