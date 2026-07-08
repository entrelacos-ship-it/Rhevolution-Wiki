sed -i '/const KnowledgeBaseView =/!b;n;a\  const activeDoc = docs.find(d => d.active) || docs[0];' src/App.tsx
