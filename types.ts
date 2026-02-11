export interface Movie {
  title: string;
  year: number;
  imdbRating: number;
  genre: string[];
  summary: string;
  ottPlatforms: string[];
  reasonForMatch: string;
  moodKeywords: string[];
}

export interface RecommendationResponse {
  movies: Movie[];
}

export interface SearchState {
  query: string;
  languages: string[];
  isLoading: boolean;
  error: string | null;
  hasSearched: boolean;
}