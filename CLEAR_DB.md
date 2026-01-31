# Como Limpar IndexedDB e Testar

## 🗑️ Limpar Database

### **Método 1: Via DevTools (Recomendado)**

```
1. Abra DevTools (F12)
2. Application → Storage → IndexedDB
3. Right-click "ThreadFlowDB" → Delete
4. Refresh (F5)
```

### **Método 2: Via Console**

```js
// Cola no console do DevTools
indexedDB.deleteDatabase('ThreadFlowDB')
location.reload()
```

### **Método 3: Via Script**

```bash
# Adicionar ao package.json
"scripts": {
  "clear-db": "echo 'Open http://localhost:5173 and run: indexedDB.deleteDatabase(\"ThreadFlowDB\")'"
}
```

---

## 🧪 Testar Duplicação de Tags

### **Teste 1: Load Inicial**

```
1. Limpar DB (método acima)
2. npm run dev
3. Settings → Tags
4. ✅ Verificar: 4 tags (Promising, Dead end, Needs review, Approved)
```

### **Teste 2: Reload Múltiplo**

```
1. Com app rodando
2. Refresh (F5) 5 vezes
3. Settings → Tags
4. ✅ Ainda 4 tags (não 8, 12, 16...)
```

### **Teste 3: StrictMode (Dev)**

```
1. Limpar DB
2. Abrir console: veja log "Seeded X default tags"
3. ✅ Log aparece apenas 1 vez
4. Settings → Tags → 4 tags
```

---

## 🔍 Debug

### **Ver Tags no Console**

```js
// Cola no console
(async () => {
  const db = await window.indexedDB.open('ThreadFlowDB')
  const tx = db.transaction('tags', 'readonly')
  const tags = await tx.objectStore('tags').getAll()
  console.table(tags.onsuccess?.target?.result || [])
})()
```

### **Contar Tags**

```js
// Cola no console
(async () => {
  const db = await window.indexedDB.open('ThreadFlowDB', 2)
  db.onsuccess = (e) => {
    const database = e.target.result
    const tx = database.transaction('tags', 'readonly')
    const store = tx.objectStore('tags')
    const countRequest = store.count()
    countRequest.onsuccess = () => {
      console.log(`Total tags: ${countRequest.result}`)
    }
  }
})()
```

---

## 🐛 Problema Anterior

**Causa da Duplicação:**

1. **React StrictMode** em dev roda useEffect 2x
2. **Dependencies array** `[loadConversations, loadTags]` causava re-runs
3. **Query incorreta** em seedDefaultTags permitia duplicação

**Correções Aplicadas:**

✅ `useRef` para garantir execução única
✅ Array vazio `[]` no useEffect
✅ Flags `seeding`/`seeded` em seedDefaultTags
✅ Check por nome (não só count) de tags

---

## ✅ Resultado Esperado

```
Initial Load:
  Console: "Seeded 4 default tags"
  Settings → Tags: 4 default tags

After 5 Reloads:
  Console: (sem logs de seed)
  Settings → Tags: 4 default tags (não mudou)

After Clear DB:
  Console: "Seeded 4 default tags"
  Settings → Tags: 4 default tags (fresh)
```

---

**Se ainda duplicar, reporte com:**
- Browser + version
- Console logs
- Screenshot de Settings → Tags
