export async function trackQueryPattern(supabase: any, userId: string, query: string) {
  try {
    // Get or create user preferences
    const { data: prefs, error: fetchError } = await supabase
      .from("newton_preferences")
      .select("*")
      .eq("user_id", userId)
      .single();

    const normalizedQuery = query.toLowerCase().trim();
    const currentQueries = prefs?.frequently_used_queries || [];

    // Add query to the list (keep last 50)
    const updatedQueries = [normalizedQuery, ...currentQueries].slice(0, 50);

    if (!prefs) {
      // Create new preferences
      await supabase
        .from("newton_preferences")
        .insert({
          user_id: userId,
          frequently_used_queries: updatedQueries,
          preferences: {},
        });
    } else {
      // Update existing
      await supabase
        .from("newton_preferences")
        .update({
          frequently_used_queries: updatedQueries,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);
    }
  } catch (error) {
    console.error("Failed to track query pattern:", error);
  }
}

export async function checkForPatterns(supabase: any, userId: string, history: any[]) {
  try {
    const { data: prefs } = await supabase
      .from("newton_preferences")
      .select("frequently_used_queries")
      .eq("user_id", userId)
      .single();

    if (!prefs?.frequently_used_queries || prefs.frequently_used_queries.length < 5) {
      return null;
    }

    // Analyze patterns
    const queries = prefs.frequently_used_queries;
    const patterns: Record<string, number> = {};

    // Find repeated themes
    const keywords = ["payment", "kyc", "compliance", "deal", "revenue", "validation", "pending"];
    
    for (const query of queries) {
      for (const keyword of keywords) {
        if (query.includes(keyword)) {
          patterns[keyword] = (patterns[keyword] || 0) + 1;
        }
      }
    }

    // Find the most common pattern
    const topPattern = Object.entries(patterns)
      .sort(([, a], [, b]) => b - a)
      .find(([, count]) => count >= 3);

    if (!topPattern) return null;

    const [keyword, frequency] = topPattern;

    // Generate suggestion based on pattern
    const suggestions: Record<string, any> = {
      payment: {
        pattern: "payment status checks",
        suggestedName: "Payment Status Monitor",
        suggestedDescription: "Automatically check and report on pending payments",
        triggerType: "schedule",
        estimatedTimeSaved: "10 min/day",
      },
      kyc: {
        pattern: "KYC validation checks",
        suggestedName: "KYC Compliance Tracker",
        suggestedDescription: "Monitor KYC submissions and alert on incomplete validations",
        triggerType: "schedule",
        estimatedTimeSaved: "15 min/day",
      },
      compliance: {
        pattern: "compliance monitoring",
        suggestedName: "Compliance Alert Agent",
        suggestedDescription: "Track compliance issues and send notifications",
        triggerType: "event",
        estimatedTimeSaved: "20 min/day",
      },
      deal: {
        pattern: "deal updates",
        suggestedName: "Deal Activity Monitor",
        suggestedDescription: "Track deal progress and provide daily summaries",
        triggerType: "schedule",
        estimatedTimeSaved: "15 min/day",
      },
      revenue: {
        pattern: "revenue analysis",
        suggestedName: "Revenue Analytics Agent",
        suggestedDescription: "Automatically analyze revenue metrics and trends",
        triggerType: "schedule",
        estimatedTimeSaved: "30 min/week",
      },
    };

    const suggestion = suggestions[keyword];
    if (suggestion) {
      return {
        ...suggestion,
        frequency,
      };
    }

    return null;
  } catch (error) {
    console.error("Failed to check patterns:", error);
    return null;
  }
}
