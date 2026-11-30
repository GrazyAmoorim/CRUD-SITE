
const { createClient } = require('@supabase/supabase-js');

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false }
});

const TIPOS = ['filme', 'livro', 'serie'];
const STATUS = ['quero', 'em_andamento', 'concluido'];

function validar(b = {}) {
  const titulo = String(b.titulo ?? '').trim();
  if (!titulo || titulo.length > 150) return { erro: 'Informe um título de até 150 caracteres.' };
  if (!TIPOS.includes(b.tipo)) return { erro: 'Tipo inválido.' };
  if (!STATUS.includes(b.status)) return { erro: 'Status inválido.' };

  let nota = null;
  if (b.status === 'concluido' && b.nota !== null && b.nota !== undefined && b.nota !== '') {
    nota = Number(b.nota);
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) return { erro: 'A nota deve ser de 1 a 5.' };
  }
  const comentario = String(b.comentario ?? '').trim().slice(0, 500) || null;
  return { dados: { titulo, tipo: b.tipo, status: b.status, nota, comentario } };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_URL || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const id = req.query.id ? Number(req.query.id) : null;
  const idInvalido = req.query.id !== undefined && !Number.isInteger(id);

  try {
    // READ
    if (req.method === 'GET') {
      const { data, error } = await db.from('titulos').select('*').order('criado_em', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data);
    }

    // CREATE
    if (req.method === 'POST') {
      const { dados, erro } = validar(req.body);
      if (erro) return res.status(400).json({ erro });
      const { data, error } = await db.from('titulos').insert(dados).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    // UPDATE
    if (req.method === 'PUT') {
      if (!id || idInvalido) return res.status(400).json({ erro: 'ID inválido.' });
      const { dados, erro } = validar(req.body);
      if (erro) return res.status(400).json({ erro });
      const { data, error } = await db.from('titulos').update(dados).eq('id', id).select().maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ erro: 'Título não encontrado.' });
      return res.status(200).json(data);
    }

    // DELETE
    if (req.method === 'DELETE') {
      if (!id || idInvalido) return res.status(400).json({ erro: 'ID inválido.' });
      const { error } = await db.from('titulos').delete().eq('id', id);
      if (error) throw error;
      return res.status(204).end();
    }

    res.setHeader('Allow', 'GET, POST, PUT, DELETE, OPTIONS');
    return res.status(405).json({ erro: 'Método não permitido.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
};