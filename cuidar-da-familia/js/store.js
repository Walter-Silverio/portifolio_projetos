/* Armazenamento local (localStorage). Todos os dados ficam no aparelho. */

const Store = {
  KEY: 'cuidarDaFamilia:v1',
  data: {},

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      this.data = raw ? JSON.parse(raw) : {};
    } catch (e) {
      this.data = {};
    }
    if (!this.data || typeof this.data !== 'object' || Array.isArray(this.data)) this.data = {};
    if (!this.data.config) this.data.config = { nomeFamilia: '' };
  },

  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.data));
    } catch (e) {
      toast('Não foi possível salvar neste navegador.');
    }
  },

  all(col) {
    if (!Array.isArray(this.data[col])) this.data[col] = [];
    return this.data[col];
  },

  get(col, id) {
    return this.all(col).find((x) => x.id === id);
  },

  upsert(col, item) {
    const list = this.all(col);
    if (!item.id) {
      item.id = uid();
      item.criadoEm = new Date().toISOString();
      list.push(item);
    } else {
      const i = list.findIndex((x) => x.id === item.id);
      if (i >= 0) list[i] = item;
      else list.push(item);
    }
    this.save();
    return item;
  },

  remove(col, id) {
    this.data[col] = this.all(col).filter((x) => x.id !== id);
    this.save();
  },

  replace(data) {
    this.data = data;
    if (!this.data.config) this.data.config = { nomeFamilia: '' };
    this.save();
  },

  isEmpty() {
    return !Object.keys(this.data).some((k) => k !== 'config' && Array.isArray(this.data[k]) && this.data[k].length);
  },
};

function memberName(id) {
  const m = id && Store.get('membros', id);
  return m ? m.nome : '';
}
