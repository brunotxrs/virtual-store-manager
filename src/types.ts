// This file contains the TypeScript interfaces for the Client and Product entities.

// --- Interface for Client ---
export interface Client {
    id?: number;
    name: string;
    email: string;
    phone: string;
    created_at?: Date;
}


// --- Interface for Product ---
export interface Product {
    id?: number;
    name: string;
    price: number;
    created_at?: Date;
}

// --- Interface for Inventory ---
export interface Inventory {
    product_id: number;
    quantity: number;
    updated_at?: Date;
}

// --- Type for OrderStatus ---
export type OrderStatus = 'PENDING' | 'PAID' | 'CANCELED';

// --- Interface for Order ---
export interface Order {
    id?: number;
    client_id: number;
    status: OrderStatus;
    total: number;
    created_at?: Date;
}

// --- Interface for OrderItem ---
export interface OrderItem {
    id?: number;
    order_id: number;
    product_id: number;
    quantity: number;
    unit_price: number;

}

// --- Type for PaymentMethod ---
export type PaymentMethod = 'CARD' | 'BOLETO' | 'PIX' | 'CASH';

// --- Interface for Payment ---
export interface Payment {
    id?:number;
    order_id: number;
    method: PaymentMethod;
    amount: number;
    paid_at?: Date;

}

// Classes com construtores e modificadores de acesso (RF19)

// --- Class for ClientClass ---
export class ClientClass {
    constructor(
        public name: string,
        public email: string,
        public phone: string,
        public id?: number
    ){}
}

// --- Class for ProductClass ---
export class ProductClass {
    constructor(
        public name: string,
        public price: number,
        public id?: number
    ){}
}