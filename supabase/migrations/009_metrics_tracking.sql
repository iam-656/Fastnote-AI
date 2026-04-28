-- Migration: 009_metrics_tracking.sql
-- Adds columns and high-performance RPC for evaluation metrics

-- Add refinements count
ALTER TABLE summaries
ADD COLUMN IF NOT EXISTS refinements_count INT DEFAULT 0;

-- Add action item accuracy specifically for tracking task matching
ALTER TABLE summaries
ADD COLUMN IF NOT EXISTS action_item_accuracy FLOAT;

-- Create an RPC to compute all metrics in one fast SQL query
CREATE OR REPLACE FUNCTION get_evaluation_metrics()
RETURNS TABLE (
  total_summaries bigint,
  total_refinements bigint,
  average_edit_rate float,
  average_satisfaction float,
  average_action_item_accuracy float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_summaries,
    COALESCE(SUM(refinements_count), 0)::bigint as total_refinements,
    -- Edit rate is already computed and stored as a normalized float (0.0 to 1.0)
    -- We take the average of all rows that have an edit distance recorded
    COALESCE(AVG(edit_distance) FILTER (WHERE edit_distance IS NOT NULL), 0.0)::float as average_edit_rate,
    -- Satisfaction is the average of user feedback (-1 to 1)
    COALESCE(AVG(user_feedback) FILTER (WHERE user_feedback IS NOT NULL), 0.0)::float as average_satisfaction,
    -- Action item accuracy is the average of our Python-computed complex matching algorithm
    COALESCE(AVG(action_item_accuracy) FILTER (WHERE action_item_accuracy IS NOT NULL), 1.0)::float as average_action_item_accuracy
  FROM summaries;
END;
$$;
