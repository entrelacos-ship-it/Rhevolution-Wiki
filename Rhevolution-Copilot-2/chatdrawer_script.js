const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `const ChatDrawer = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {`;

console.log(content.indexOf(target));
