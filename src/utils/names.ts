const SURNAME = /(ov|ev|ova|eva|iva)$/i

/** «Vali Aliyev» → «Aliyev Vali»; null when the name already starts with the surname or it is not clear. */
export function surnameFirst(name: string): string | null {
  const words = name.trim().split(/\s+/)
  if (words.length !== 2 || SURNAME.test(words[0]) || !SURNAME.test(words[1])) return null
  return `${words[1]} ${words[0]}`
}
