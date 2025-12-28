import { supabase } from "@/integrations/supabase/client";

export type FirecrawlResult = {
  url: string;
  title?: string;
  description?: string;
  markdown?: string;
  html?: string;
};

export type FirecrawlSearchResponse = {
  success: boolean;
  error?: string;
  data?: FirecrawlResult[];
  isMockData?: boolean;
};

// Mock results for demo mode when Edge Function is unavailable
const getMockResults = (query: string): FirecrawlResult[] => {
  const searchTerms = query.toLowerCase();
  
  // Generate contextual mock results based on common exam topics
  const mockTopics = [
    {
      url: "https://www.youtube.com/watch?v=example1",
      title: `${query} - Complete Tutorial for Beginners`,
      description: `Learn ${query} from scratch with this comprehensive video guide. Perfect for exam preparation and understanding core concepts.`,
    },
    {
      url: "https://www.geeksforgeeks.org/example",
      title: `${query} - GeeksforGeeks`,
      description: `A detailed article covering ${query} with examples, practice problems, and interview questions for placement preparation.`,
    },
    {
      url: "https://www.youtube.com/watch?v=example2",
      title: `Master ${query} in 30 Minutes`,
      description: `Quick revision video for ${query}. Covers all important topics you need to know for your exams.`,
    },
    {
      url: "https://leetcode.com/discuss/example",
      title: `${query} - Practice Problems & Solutions`,
      description: `Curated list of practice problems related to ${query} with detailed solutions and explanations.`,
    },
    {
      url: "https://www.tutorialspoint.com/example",
      title: `${query} Tutorial - TutorialsPoint`,
      description: `Step-by-step tutorial explaining ${query} concepts with examples and diagrams for better understanding.`,
    },
    {
      url: "https://www.youtube.com/watch?v=example3",
      title: `${query} - Interview Questions Explained`,
      description: `Top interview questions on ${query} explained with detailed answers. Great for placement preparation.`,
    },
  ];
  
  return mockTopics;
};

export const firecrawlApi = {
  async search(
    query: string,
    options?: {
      limit?: number;
      tbs?: string;
      videosOnly?: boolean;
    },
  ): Promise<FirecrawlSearchResponse> {
    try {
      const { data, error } = await supabase.functions.invoke("firecrawl-search", {
        body: {
          query,
          options: {
            limit: options?.limit ?? 8,
            tbs: options?.tbs,
            scrapeOptions: undefined,
          },
        },
      });

      if (error) {
        console.warn("firecrawl.search edge function unavailable, using mock data:", error.message);
        // Return mock data when Edge Function fails
        const mockData = getMockResults(query);
        const filtered = options?.videosOnly
          ? mockData.filter((r) => /youtube\.com|youtu\.be/.test(r.url))
          : mockData;
        return { success: true, data: filtered.slice(0, options?.limit ?? 8), isMockData: true };
      }

      // Firecrawl v1 often nests results in data.data
      const raw = (data as any) ?? {};
      const items: FirecrawlResult[] = raw.data ?? raw.results ?? [];

      const filtered = options?.videosOnly
        ? items.filter((r) => /youtube\.com|youtu\.be/.test(r.url))
        : items;

      return { success: true, data: filtered };
    } catch (err) {
      console.warn("firecrawl.search failed, using mock data:", err);
      // Return mock data on any error
      const mockData = getMockResults(query);
      const filtered = options?.videosOnly
        ? mockData.filter((r) => /youtube\.com|youtu\.be/.test(r.url))
        : mockData;
      return { success: true, data: filtered.slice(0, options?.limit ?? 8), isMockData: true };
    }
  },
};
