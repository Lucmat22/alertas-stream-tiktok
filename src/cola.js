class ColaAlertas {
  constructor(options = {}) {
    this.duracionMs = options.duracionMs || 5000;
    this.pendientes = [];
    this.activa = null;
    this.expiraEn = null;
    this.siguienteId = 1;
  }

  encolar(evento) {
    if (evento.tipo === 'like') {
      const existente = this.pendientes.find((a) => a.tipo === 'like' && a.usuario === evento.usuario);
      if (existente) {
        existente.cantidad += 1;
        if (evento.detalle) existente.detalle = evento.detalle;
        return existente;
      }
    }
    const alerta = {
      id: this.siguienteId++,
      tipo: evento.tipo,
      usuario: evento.usuario,
      detalle: evento.detalle || '',
      cantidad: 1,
      creadaEn: new Date().toISOString()
    };
    this.pendientes.push(alerta);
    return alerta;
  }

  procesar(ahora = Date.now()) {
    if (this.activa && this.expiraEn !== null && ahora >= this.expiraEn) {
      this.activa = null;
      this.expiraEn = null;
    }
    if (!this.activa && this.pendientes.length > 0) {
      this.activa = this.pendientes.shift();
      this.expiraEn = ahora + this.duracionMs;
      return this.activa;
    }
    return null;
  }

  avanzar(ahora = Date.now()) {
    this.activa = null;
    this.expiraEn = null;
    return this.procesar(ahora);
  }

  actual() {
    return this.activa;
  }

  enEspera() {
    return [...this.pendientes];
  }

  tamanio() {
    return this.pendientes.length;
  }

  vaciar() {
    this.pendientes = [];
    this.activa = null;
    this.expiraEn = null;
  }
}

module.exports = { ColaAlertas };
