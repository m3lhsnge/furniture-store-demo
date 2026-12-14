// Ücretsiz Supabase projesini uykuya düşmekten korur. Sadece publishable key ile herkese açık bir okuma yapar.
export default async () => {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const res = await fetch(`${url}/rest/v1/categories?select=id&limit=1`, { headers: { apikey: key } })
  console.log('supabase keepalive', res.status)
  if (!res.ok) throw new Error(`Supabase yanıtı ${res.status}`)
}

export const config = { schedule: '0 6 * * 1,4' } // Pzt ve Per 06:00 UTC (09:00 TR)
