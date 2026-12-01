export interface Producto {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  tags: string[];
  brand: string;
  sku: string;
  weight: number;
  dimensions: Dimensiones;
  warrantyInformation: string;
  shippingInformation: string;
  availabilityStatus: string;
  reviews: Resena[];
  returnPolicy: string;
  minimumOrderQuantity: number;
  meta: MetaProducto;
  images: string[];
  thumbnail: string;
}

export interface Dimensiones {
  width: number;
  height: number;
  depth: number;
}

export interface Resena {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
  reviewerEmail: string;
}

export interface MetaProducto {
  createdAt: string;
  updatedAt: string;
  barcode: string;
  qrCode: string;
}

export interface PaginaProductos {
  products: Producto[];
  total: number;
  skip: number;
  limit: number;
}

export interface NuevoProducto {
  title: string;
  price: number;
  stock: number;
  category: string;
}

export interface ProductoCreado extends NuevoProducto {
  id: number;
}