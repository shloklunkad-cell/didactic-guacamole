import React, { useState, useEffect } from 'react';
import { Movie, SearchState } from './types';
import { getMovieRecommendations } from './services/geminiService';
import HeroSection from './components/HeroSection';
import MovieCard from './components/MovieCard';
import { InfoIcon, ChevronLeftIcon, ChevronRightIcon, HeartIcon, FilmIcon } from './components/icons';

const App: React.FC = () => {
  const [view, setView] = useState<'search' | 'watchlist'>('search');
  const [watchlist, setWatchlist] = useState<Movie[]>([]);

  const [pages, setPages] = useState<Movie[][]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  
  const [searchState, setSearchState] = useState<SearchState>({
    query: "",
    languages: ["Any"],
    isLoading: false,
    error: null,
    hasSearched: false,
  });
  
  const [isGeneratingPage, setIsGeneratingPage] = useState(false);

  // Load watchlist on mount
  useEffect(() => {
    const saved = localStorage.getItem('morec_watchlist');
    if (saved) {
      try {
        setWatchlist(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load watchlist");
      }
    }
  }, []);

  // Save watchlist on change
  useEffect(() => {
    localStorage.setItem('morec_watchlist', JSON.stringify(watchlist));
  }, [watchlist]);

  const handleToggleWatchlist = (movie: Movie) => {
    setWatchlist(prev => {
      const exists = prev.some(m => m.title === movie.title);
      if (exists) {
        return prev.filter(m => m.title !== movie.title);
      } else {
        return [...prev, movie];
      }
    });
  };

  const handleSearch = async (query: string, languages: string[]) => {
    setView('search');
    setSearchState({ query, languages, isLoading: true, error: null, hasSearched: true });
    setPages([]);
    setCurrentPage(0);
    setIsGeneratingPage(false);

    try {
      const recommendations = await getMovieRecommendations(query, languages);
      setPages([recommendations]);
      setSearchState(prev => ({ ...prev, isLoading: false }));
    } catch (err) {
      setSearchState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: "Failed to fetch recommendations. Please try again." 
      }));
    }
  };

  const handleMoreLikeThis = (movie: Movie) => {
    const prompt = `Movies similar to "${movie.title}" (${movie.year}) that capture the same vibe: ${movie.reasonForMatch}`;
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Use existing selected languages for consistency
    handleSearch(prompt, searchState.languages);
  };

  const handleGenerateNextPage = async () => {
    if (!searchState.query || isGeneratingPage) return;

    const isLastPage = currentPage === pages.length - 1;

    if (!isLastPage) {
      setCurrentPage(prev => prev + 1);
      return;
    }

    setIsGeneratingPage(true);
    try {
      const existingTitles = pages.flat().map(m => m.title);
      const newRecommendations = await getMovieRecommendations(searchState.query, searchState.languages, existingTitles);
      
      const uniqueNewMovies = newRecommendations.filter(
        newMovie => !existingTitles.some(title => title.toLowerCase() === newMovie.title.toLowerCase())
      );

      if (uniqueNewMovies.length > 0) {
        setPages(prev => [...prev, uniqueNewMovies]);
        setCurrentPage(prev => prev + 1);
      } else {
        alert("No more unique movies found for this mood!");
      }

    } catch (err) {
      console.error("Failed to load more movies", err);
    } finally {
      setIsGeneratingPage(false);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 0) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const jumpToPage = (pageIndex: number) => {
    if (pageIndex >= 0 && pageIndex < pages.length) {
      setCurrentPage(pageIndex);
    }
  };

  // Determine what content to show
  const isWatchlistView = view === 'watchlist';
  const displayedMovies = isWatchlistView ? watchlist : (pages[currentPage] || []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0a] text-neutral-100">
      
      {/* Navigation Header */}
      <nav className="border-b border-neutral-800 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
           <div className="flex items-center gap-2 text-orange-500 cursor-pointer" onClick={() => setView('search')}>
             <FilmIcon className="w-5 h-5" />
             <span className="font-bold tracking-widest text-sm uppercase text-white">Morec</span>
           </div>
           
           <div className="flex gap-4">
             <button 
               onClick={() => setView('search')}
               className={`text-sm font-medium transition-colors ${!isWatchlistView ? 'text-orange-500' : 'text-neutral-400 hover:text-white'}`}
             >
               Discover
             </button>
             <button 
               onClick={() => setView('watchlist')}
               className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${isWatchlistView ? 'text-orange-500' : 'text-neutral-400 hover:text-white'}`}
             >
               <HeartIcon className="w-4 h-4" filled={isWatchlistView} />
               My List ({watchlist.length})
             </button>
           </div>
        </div>
      </nav>

      {/* Show Hero only when not in watchlist view and haven't searched, OR always show mini version? 
          Design choice: Always show Hero on Search View to allow new searches easily.
      */}
      {!isWatchlistView && (
        <HeroSection onSearch={handleSearch} isLoading={searchState.isLoading} />
      )}

      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* VIEW: WATCHLIST */}
        {isWatchlistView && (
          <div className="space-y-8">
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold text-white">Your Watchlist</h2>
              <div className="h-px flex-grow bg-neutral-800"></div>
            </div>
            
            {watchlist.length === 0 ? (
              <div className="text-center py-20 text-neutral-500">
                <HeartIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p className="text-lg">Your list is empty.</p>
                <p className="text-sm mt-2">Go discover some movies and heart the ones you like!</p>
                <button 
                  onClick={() => setView('search')}
                  className="mt-6 px-6 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-full text-sm font-medium transition-colors"
                >
                  Find Movies
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-8">
                {watchlist.map((movie, index) => (
                  <MovieCard 
                    key={`watchlist-${movie.title}-${index}`} 
                    movie={movie} 
                    index={index}
                    isInWatchlist={true}
                    onToggleWatchlist={handleToggleWatchlist}
                    onMoreLikeThis={handleMoreLikeThis}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW: SEARCH RESULTS */}
        {!isWatchlistView && (
          <>
            {/* Error State */}
            {searchState.error && (
              <div className="max-w-md mx-auto bg-red-950/30 border border-red-500/20 rounded-lg p-6 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-900/20 mb-4">
                    <InfoIcon className="w-6 h-6 text-red-500" />
                </div>
                <h3 className="text-lg font-bold text-red-200 mb-2">System Glitch</h3>
                <p className="text-red-300/80 text-sm">{searchState.error}</p>
              </div>
            )}

            {/* Loading Skeleton */}
            {searchState.isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-pulse">
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="bg-neutral-900 rounded-xl h-[550px] border border-neutral-800"></div>
                ))}
              </div>
            )}

            {/* Results */}
            {!searchState.isLoading && displayedMovies.length > 0 && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4 w-full">
                    <h2 className="text-2xl font-bold text-white whitespace-nowrap">
                        Page {currentPage + 1}
                    </h2>
                    <div className="h-px flex-grow bg-neutral-800"></div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-8">
                  {displayedMovies.map((movie, index) => (
                    <MovieCard 
                      key={`${movie.title}-${index}`} 
                      movie={movie} 
                      index={index} 
                      isInWatchlist={watchlist.some(m => m.title === movie.title)}
                      onToggleWatchlist={handleToggleWatchlist}
                      onMoreLikeThis={handleMoreLikeThis}
                    />
                  ))}
                </div>

                {/* Pagination Controls */}
                <div className="pt-12 flex flex-col items-center justify-center gap-6 border-t border-neutral-800/50 mt-8">
                  <div className="flex items-center gap-2">
                    <button 
                        onClick={handlePreviousPage}
                        disabled={currentPage === 0 || isGeneratingPage}
                        className="p-3 rounded-full hover:bg-neutral-800 text-neutral-400 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                    >
                      <ChevronLeftIcon className="w-5 h-5" />
                    </button>

                    <div className="flex items-center gap-2 bg-neutral-900 p-1.5 rounded-full border border-neutral-800">
                        {pages.map((_, idx) => (
                          <button
                            key={idx}
                            onClick={() => jumpToPage(idx)}
                            disabled={isGeneratingPage}
                            className={`w-8 h-8 rounded-full text-xs font-bold transition-all ${
                              currentPage === idx 
                                ? 'bg-orange-600 text-white shadow-lg shadow-orange-500/20' 
                                : 'text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                    </div>

                    <button 
                        onClick={handleGenerateNextPage}
                        disabled={isGeneratingPage} 
                        className="p-3 rounded-full hover:bg-neutral-800 text-neutral-400 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                    >
                      <ChevronRightIcon className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Generate More Button (Only visible on last page) */}
                  {currentPage === pages.length - 1 && (
                    <div className="flex flex-col items-center gap-3">
                        {isGeneratingPage && (
                          <div className="flex items-center gap-2 text-orange-500 animate-pulse mb-2">
                            <span className="text-xs font-bold uppercase tracking-widest">Scanning Archives...</span>
                          </div>
                        )}
                        
                        <button 
                            onClick={handleGenerateNextPage}
                            disabled={isGeneratingPage}
                            className="group relative px-8 py-3 bg-neutral-900 hover:bg-neutral-800 text-orange-500 hover:text-orange-400 font-bold tracking-wide rounded-full border border-neutral-800 hover:border-orange-500/50 transition-all shadow-lg hover:shadow-orange-500/10 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                        >
                            <span className="relative z-10 flex items-center gap-2 text-sm">
                              {isGeneratingPage ? 'Loading...' : 'GENERATE PAGE ' + (pages.length + 1)}
                              {!isGeneratingPage && (
                                <ChevronRightIcon className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                              )}
                            </span>
                        </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Empty State / Initial State */}
            {!searchState.hasSearched && !searchState.isLoading && (
               <div className="text-center py-20 opacity-30 pointer-events-none select-none">
                 <FilmIcon className="w-24 h-24 mx-auto text-neutral-700 mb-4" />
                 <p className="text-neutral-500 text-xl font-light">Awaiting your prompt...</p>
               </div>
            )}
            
            {/* No Results found */}
            {searchState.hasSearched && displayedMovies.length === 0 && !searchState.isLoading && !searchState.error && (
               <div className="text-center py-20 text-neutral-500">
                 <p className="text-lg">No movies found matching that specific criteria.</p>
                 <p className="mt-2 text-sm">Try broadening your search or switching languages.</p>
               </div>
            )}
          </>
        )}

      </main>

      <footer className="bg-black border-t border-neutral-900 py-10">
         <div className="container mx-auto px-4 text-center">
            <p className="text-neutral-600 text-sm">
              &copy; {new Date().getFullYear()} Morec. <span className="text-orange-900/50">Engineered with Gemini.</span>
            </p>
         </div>
      </footer>
    </div>
  );
};

export default App;