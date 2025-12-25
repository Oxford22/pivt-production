import newtonPortrait from "@/assets/isaac-newton-portrait.png";

export function NewtonLogo({ size = 80 }: { size?: number }) {
  return (
    <div 
      className="inline-flex items-center justify-center rounded-full bg-gradient-to-br from-newton-primary to-newton-accent p-1 animate-breathing ring-2 ring-newton-primary/20"
      style={{ width: size, height: size }}
    >
      <div className="w-full h-full rounded-full bg-white/95 flex items-center justify-center overflow-hidden">
        <img 
          src={newtonPortrait} 
          alt="Isaac Newton Portrait"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}
