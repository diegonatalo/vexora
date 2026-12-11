/**
 * Quantas vezes uma conta pode salvar o currículo por janela. O editor salva um
 * rascunho a cada pausa de 600 ms na digitação, um de cada vez, então quem digita
 * sem parar fica abaixo de 100 por minuto; 120 por minuto (duas por segundo, sem
 * parar) só segura um script. Contado por conta, no banco (`rate_limit`, a tabela do
 * limite de tentativas do Better Auth), para valer em todas as instâncias da Vercel.
 */
export const WRITE_RATE = { windowMs: 60_000, max: 120 } as const;

/** A chave do contador da conta em `rate_limit` (as do Better Auth começam pelo IP). */
export const writeLimitKey = (userId: string) => `vexora:writes:${userId}`;
