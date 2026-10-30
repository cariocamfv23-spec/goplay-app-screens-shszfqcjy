import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = "https://xjpzglglpkeggpywqtac.supabase.co"
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhqcHpnbGdscGtlZ2dweXdxdGFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDAxNTMwODgsImV4cCI6MjA1NTcyOTA4OH0.fake"

// We will sign in with demo user
async function run() {
  // Let's read anon key from src/lib/supabase/client.ts or env
  const fs = await import("fs")
  const clientContent = fs.readFileSync("src/lib/supabase/client.ts", "utf-8")
  const urlMatch = clientContent.match(/supabaseUrl\s*=\s*['"]([^'"]+)['"]/)
  const keyMatch = clientContent.match(/supabaseAnonKey\s*=\s*['"]([^'"]+)['"]/)

  const url = urlMatch ? urlMatch[1] : SUPABASE_URL
  const key = keyMatch ? keyMatch[1] : SUPABASE_ANON_KEY

  console.log("Connecting to Supabase at:", url)
  const supabase = createClient(url, key)

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email: "cariocamfv23@gmail.com",
      password: "Skip@Pass",
    })

  if (authError || !authData.session) {
    console.error("Auth failed:", authError)
    process.exit(1)
  }

  const token = authData.session.access_token
  console.log("Logged in successfully. User ID:", authData.user.id)
  console.log("Invoking create-live edge function...")

  const edgeResponse = await fetch(`${url}/functions/v1/create-live`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      apikey: key,
    },
    body: JSON.stringify({
      title: "Teste Verificacao Cloudflare Stream QA",
      sport: "Futebol",
    }),
  })

  const status = edgeResponse.status
  const text = await edgeResponse.text()
  console.log("Edge function status code:", status)
  console.log("Edge function response body:", text)

  let parsed: any = null
  try {
    parsed = JSON.parse(text)
  } catch {
    //
  }

  if (parsed?.success && parsed?.stream) {
    console.log("SUCCESS! Live stream created in Cloudflare and Supabase!")
    console.log("Stream ID:", parsed.stream.id)
    console.log("Cloudflare Video ID:", parsed.stream.cloudflare_video_id)
    console.log("RTMPS URL:", parsed.connection?.rtmps_url)

    // Test get-live-status
    console.log("\nTesting get-live-status edge function...")
    const statusRes = await fetch(
      `${url}/functions/v1/get-live-status?streamId=${parsed.stream.id}`,
      {
        method: "GET",
        headers: {
          apikey: key,
        },
      },
    )
    console.log("get-live-status status code:", statusRes.status)
    console.log("get-live-status response body:", await statusRes.text())

    // Test end-live
    console.log("\nTesting end-live edge function...")
    const endRes = await fetch(`${url}/functions/v1/end-live`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        apikey: key,
      },
      body: JSON.stringify({ streamId: parsed.stream.id }),
    })
    console.log("end-live status code:", endRes.status)
    console.log("end-live response body:", await endRes.text())
  } else if (parsed?.code === "cloudflare_not_configured") {
    console.error("STILL RETURNED cloudflare_not_configured!")
  } else if (parsed?.code === "cloudflare_api_error") {
    console.log(
      "Cloudflare API error occurred (Token reached Cloudflare API):",
      parsed.details,
    )
  } else {
    console.log("Other response:", parsed)
  }
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
