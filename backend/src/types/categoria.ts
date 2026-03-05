// Tipos para categorías y subcategorías (fuente: BD GPC/Neon)

export interface Categoria {
  id: number;
  nombre: string;
  esNinguna: boolean;
  fechaCreacion: Date;
}

export interface Subcategoria {
  id: number;
  categoriaId: number;
  nombre: string;
  esNinguna: boolean;
  fechaCreacion: Date;
}
