// shortcut: shim removed SlowBuffer for Node >=22 so buffer-equal-constant-time loads; drop when jsonwebtoken drops the dep
const buf = require('buffer');
if (!buf.SlowBuffer) {
  buf.SlowBuffer = function SlowBuffer() {};
}
export {};
