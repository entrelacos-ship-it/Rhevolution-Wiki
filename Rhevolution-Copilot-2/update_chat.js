const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Find the start of ChatDrawer
const startIdx = content.indexOf('const ChatDrawer =');
const endIdx = content.indexOf('export default function App()');

console.log("Start", startIdx, "End", endIdx);
