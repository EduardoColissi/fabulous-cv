import { datasetShape } from "@cv/data";

/**
 * Scaffolding page.
 *
 * It exists to prove the wiring end to end — the app compiles, Tailwind emits,
 * and `@cv/data` crosses the package boundary through `transpilePackages`. The
 * resume document itself replaces this file at step 18.
 */
export default function Home() {
  const sections = Object.keys(datasetShape.shape);

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-sm text-[--color-paper]/60">fabulous-cv</p>
        <h1 className="text-balance font-semibold text-4xl tracking-tight">
          O currículo ainda não tem conteúdo — o modelo dele já existe.
        </h1>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-[--color-paper]/60 text-sm uppercase tracking-widest">
          Seções validadas pelo schema
        </h2>
        <ul className="flex flex-wrap gap-2">
          {sections.map((section) => (
            <li
              key={section}
              className="rounded border border-[--color-paper]/20 px-3 py-1 font-mono text-sm"
            >
              {section}
            </li>
          ))}
        </ul>
      </section>

      <p className="text-[--color-paper]/70 leading-relaxed">
        Cada uma dessas seções é validada na carga por Zod, com integridade referencial entre
        afirmações e evidências. O conteúdo entra nos próximos passos; a partir daí esta página dá
        lugar ao documento do currículo, servido em HTML pelo servidor.
      </p>
    </main>
  );
}
