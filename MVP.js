const express = require('express');
const app = express();
app.use(express.json());

// "banco de dados" em memória — só pra começar
let products = [
  { id: 1, name: 'Ração para Cães 10kg', price: 129.9, stock: 20 },
  { id: 2, name: 'Brinquedo Mordedor', price: 19.9, stock: 50 },
];
let nextId = 3;

// Listar produtos
app.get('/api/products', (req, res) => {
  res.json(products);
});

// Buscar um produto
app.get('/api/products/:id', (req, res) => {
  const product = products.find(p => p.id === Number(req.params.id));
  if (!product) return res.status(404).json({ error: 'Produto não encontrado.' });
  res.json(product);
});

// Cadastrar produto
app.post('/api/products', (req, res) => {
  const { name, price, stock } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: 'Nome e preço são obrigatórios.' });
  }
  const product = { id: nextId++, name, price, stock: stock || 0 };
  products.push(product);
  res.status(201).json(product);
});

app.listen(3000, () => console.log('🐾 Rodando em http://localhost:3000'));
