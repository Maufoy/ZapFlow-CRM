
// ROTA DESATIVADA - A lógica foi movida para um endpoint que pode ser gerenciado pelo Genkit
// ou outra solução de backend que lide melhor com autenticação de servidor.
// Manter o arquivo evita quebras em links existentes, mas a funcionalidade foi removida.

import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  console.warn("O endpoint /api/webhook foi chamado, mas está desativado. A lógica de recebimento de mensagens precisa ser reimplementada em um ambiente de servidor estável.");
  
  // Retorna uma resposta indicando que o endpoint não está ativo,
  // mas não um erro 500 para não alarmar desnecessariamente.
  return NextResponse.json({
    success: false,
    message: 'Endpoint desativado temporariamente. A lógica de recebimento de mensagens está sendo reavaliada.',
  }, { status: 503 }); // 503 Service Unavailable
}

export async function GET(request: Request) {
    return NextResponse.json({ message: "Este endpoint agora espera requisições POST para mensagens recebidas." }, { status: 200 });
}
