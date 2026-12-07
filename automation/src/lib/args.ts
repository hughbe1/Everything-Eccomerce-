/** Tiny argv parser: positional args plus --flag and --key value / --key=value. */
export function parseArgs(argv: string[]): { _: string[]; flags: Record<string, string | true> } {
  const _: string[] = []
  const flags: Record<string, string | true> = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith("--")) {
      _.push(a)
      continue
    }
    const [k, v] = a.slice(2).split("=", 2)
    if (v !== undefined) flags[k] = v
    else if (argv[i + 1] && !argv[i + 1].startsWith("--")) flags[k] = argv[++i]
    else flags[k] = true
  }
  return { _, flags }
}

export const today = () => new Date().toISOString().slice(0, 10)
