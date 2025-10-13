'use server';

import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    console.warn("O endpoint /api/webhook foi chamado, mas está desativado. A lógica de recebimento de mensagens agora está no cliente.");
    return NextResponse.json(
        { success: false, message: "Endpoint desativado temporariamente. A lógica de recebimento de mensagens está sendo reavaliada." },
        { status: 503 } // 503 Service Unavailable
    );
}

export async function GET(request: Request) {
    return NextResponse.json({ message: "Este endpoint está temporariamente desativado." }, { status: 503 });
}

    