-- Enable realtime for deal_financials table
ALTER PUBLICATION supabase_realtime ADD TABLE public.deal_financials;

-- Also enable for related tables that may need real-time updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.metric_discrepancies;
ALTER PUBLICATION supabase_realtime ADD TABLE public.deal_insights;