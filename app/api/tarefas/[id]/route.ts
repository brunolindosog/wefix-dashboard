import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const patchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional().nullable(),
  status: z.enum(['PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA']).optional(),
  priority: z.enum(['BAIXA', 'MEDIA', 'ALTA', 'URGENTE']).optional(),
  dueDate: z.string().optional().nullable(),
  osCodigo: z.string().optional().nullable(),
  osCliente: z.string().optional().nullable(),
  assignedTo: z.string().optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const task = await prisma.task.findFirst({ where: { id: params.id, userId: user.id } });
  if (!task) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { dueDate, status, ...rest } = parsed.data;

  const updated = await prisma.task.update({
    where: { id: params.id },
    data: {
      ...rest,
      ...(status !== undefined && { status }),
      ...(status === 'CONCLUIDA' && { completedAt: new Date() }),
      ...(status !== undefined && status !== 'CONCLUIDA' && { completedAt: null }),
      ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
    },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const task = await prisma.task.findFirst({ where: { id: params.id, userId: user.id } });
  if (!task) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });

  await prisma.task.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
