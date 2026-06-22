// Stub for react-native-fs.
// @tensorflow/tfjs-react-native imports it only inside bundleResourceIO(),
// which this app never calls (the COCO-SSD model is loaded over the network).
// Providing an empty stub lets Metro resolve the import without pulling in the
// real native module (which would require a rebuild).
module.exports = {};
