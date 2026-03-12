export const EXAMPLE_WORLD = {
  factions: [
    {
      id: "iron-guild",
      name: "Iron Guild",
      strength: 75,
      resources: 70,
      territory: ["Northern Reaches", "Iron Mines"],
      traits: ["expansionist", "militaristic"],
    },
    {
      id: "merchant-syndicate",
      name: "Merchant Syndicate",
      strength: 55,
      resources: 85,
      territory: ["Trade Port", "Market District"],
      traits: ["mercantile", "diplomatic"],
    },
    {
      id: "border-wardens",
      name: "Border Wardens",
      strength: 65,
      resources: 50,
      territory: ["Borderlands", "Watch Towers"],
      traits: ["defensive", "loyal"],
    },
  ],
  relationships: [
    {
      faction_a_id: "iron-guild",
      faction_b_id: "merchant-syndicate",
      status: "hostile",
      tension: 85,
    },
    {
      faction_a_id: "merchant-syndicate",
      faction_b_id: "border-wardens",
      status: "neutral",
      tension: 40,
    },
    {
      faction_a_id: "iron-guild",
      faction_b_id: "border-wardens",
      status: "allied",
      tension: 15,
    },
  ],
  sim_config: { ticks: 80, llm_provider: "anthropic" },
}
