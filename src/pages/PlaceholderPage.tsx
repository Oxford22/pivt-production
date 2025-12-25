import { Card } from '@/components/ui/card';
import { Construction } from 'lucide-react';

interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export default function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <Card className="p-12 text-center max-w-md">
        <div className="flex justify-center mb-4">
          <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center">
            <Construction className="h-8 w-8 text-muted-foreground" />
          </div>
        </div>
        <h2 className="text-2xl font-semibold mb-2">{title}</h2>
        <p className="text-muted-foreground">
          {description || 'This feature is coming soon. Check back later for updates.'}
        </p>
      </Card>
    </div>
  );
}
