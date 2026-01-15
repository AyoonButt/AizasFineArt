import { useState, useCallback } from 'react';
import axios from 'axios';

/**
 * Custom hook for API calls with loading states and error handling
 */
export const useAPI = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const request = useCallback(async (config) => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios({
        timeout: 10000, // 10 second timeout
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Content-Type': 'application/json',
        },
        ...config
      });

      // Check for API response format
      if (response.data && response.data.success === false) {
        throw new Error(response.data.error || 'API request failed');
      }

      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.error || err.message || 'Request failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return { request, loading, error };
};

/**
 * Hook specifically for gallery/shop filtering
 */
export const useGalleryAPI = () => {
  const [artworks, setArtworks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pagination, setPagination] = useState(null);
  const { request, loading, error } = useAPI();

  const fetchArtworks = useCallback(async (endpoint, params = {}) => {
    try {
      const data = await request({
        method: 'GET',
        url: endpoint,
        params: params
      });

      if (data.success && data.artworks) {
        setArtworks(data.artworks);
        setTotalCount(data.pagination?.total_count || data.artworks.length);
        setPagination(data.pagination);
        return data;
      } else {
        setArtworks([]);
        setTotalCount(0);
        setPagination(null);
        return data;
      }
    } catch (err) {
      setArtworks([]);
      setTotalCount(0);
      setPagination(null);
      throw err;
    }
  }, [request]);

  const searchArtworks = useCallback(async (query, params = {}) => {
    return fetchArtworks('/api/artworks/search/', { q: query, ...params });
  }, [fetchArtworks]);

  const filterGallery = useCallback(async (filters = {}) => {
    return fetchArtworks('/api/gallery/filter/', filters);
  }, [fetchArtworks]);

  const filterShop = useCallback(async (filters = {}) => {
    return fetchArtworks('/api/shop/filter/', filters);
  }, [fetchArtworks]);

  return {
    artworks,
    totalCount,
    pagination,
    loading,
    error,
    fetchArtworks,
    searchArtworks,
    filterGallery,
    filterShop
  };
};

export default useAPI;