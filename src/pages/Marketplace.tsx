import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, ExternalLink, Car, MessageSquare, Clock, CheckCircle, AlertCircle, BarChart3, Trash2, Edit } from 'lucide-react';
import { GlowCard } from '@/components/ui/GlowCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

interface MarketplaceVehicle {
  id: string;
  url: string;
  title: string;
  price: number;
  image: string;
  location: string;
  status: 'negotiating' | 'conversing' | 'waiting' | 'confirmed';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_CONFIG = {
  negotiating: {
    label: 'Negociando',
    color: 'bg-yellow-500',
    icon: AlertCircle,
    description: 'Em negociação ativa com o proprietário'
  },
  conversing: {
    label: 'Conversando',
    color: 'bg-blue-500',
    icon: MessageSquare,
    description: 'Conversa em andamento'
  },
  waiting: {
    label: 'Aguardando',
    color: 'bg-gray-500',
    icon: Clock,
    description: 'Aguardando resposta do proprietário'
  },
  confirmed: {
    label: 'Confirmado',
    color: 'bg-green-500',
    icon: CheckCircle,
    description: 'Proprietário autorizou a venda'
  }
};

export default function Marketplace() {
  const [vehicles, setVehicles] = useState<MarketplaceVehicle[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    url: '',
    notes: '',
    status: 'conversing' as const
  });
  const [previewData, setPreviewData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Load vehicles from localStorage
  useEffect(() => {
    const savedVehicles = localStorage.getItem('marketplace-vehicles');
    if (savedVehicles) {
      setVehicles(JSON.parse(savedVehicles));
    }
  }, []);

  // Save vehicles to localStorage
  const saveVehicles = (updatedVehicles: MarketplaceVehicle[]) => {
    localStorage.setItem('marketplace-vehicles', JSON.stringify(updatedVehicles));
    setVehicles(updatedVehicles);
  };

  // Extract Facebook Marketplace data from URL
  const extractMarketplaceData = async (url: string) => {
    setIsLoading(true);
    try {
      // In a real implementation, you would use a backend service or proxy
      // to scrape the Facebook Marketplace page due to CORS restrictions
      // For now, we'll simulate with mock data
      
      // Mock data extraction - replace with actual implementation
      const mockData = {
        title: 'Honda Civic 2020 - Excelente Estado',
        price: 85000,
        image: 'https://via.placeholder.com/400x300/1e293b/ffffff?text=Honda+Civic',
        location: 'São Paulo, SP'
      };
      
      setPreviewData(mockData);
    } catch (error) {
      toast({
        title: 'Erro ao carregar preview',
        description: 'Não foi possível extrair os dados do anúncio.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Add new vehicle
  const handleAddVehicle = () => {
    if (!newVehicle.url || !previewData) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Preencha a URL do anúncio.',
        variant: 'destructive'
      });
      return;
    }

    const vehicle: MarketplaceVehicle = {
      id: Date.now().toString(),
      url: newVehicle.url,
      title: previewData.title,
      price: previewData.price,
      image: previewData.image,
      location: previewData.location,
      status: newVehicle.status,
      notes: newVehicle.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updatedVehicles = [...vehicles, vehicle];
    saveVehicles(updatedVehicles);

    // Reset form
    setNewVehicle({ url: '', notes: '', status: 'conversing' });
    setPreviewData(null);
    setIsAddDialogOpen(false);

    toast({
      title: 'Veículo adicionado',
      description: 'O veículo foi adicionado ao marketplace com sucesso.'
    });
  };

  // Update vehicle status
  const updateVehicleStatus = (id: string, status: MarketplaceVehicle['status']) => {
    const updatedVehicles = vehicles.map(v => 
      v.id === id 
        ? { ...v, status, updatedAt: new Date().toISOString() }
        : v
    );
    saveVehicles(updatedVehicles);
  };

  // Delete vehicle
  const deleteVehicle = (id: string) => {
    const updatedVehicles = vehicles.filter(v => v.id !== id);
    saveVehicles(updatedVehicles);
    toast({
      title: 'Veículo removido',
      description: 'O veículo foi removido do marketplace.'
    });
  };

  // Calculate statistics
  const stats = {
    total: vehicles.length,
    negotiating: vehicles.filter(v => v.status === 'negotiating').length,
    conversing: vehicles.filter(v => v.status === 'conversing').length,
    waiting: vehicles.filter(v => v.status === 'waiting').length,
    confirmed: vehicles.filter(v => v.status === 'confirmed').length
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Facebook Marketplace</h1>
            <p className="text-slate-400 text-sm mt-1">Gerencie veículos do marketplace e acompanhe o pipeline</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Veículo
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-2xl">
              <DialogHeader>
                <DialogTitle>Adicionar Veículo do Marketplace</DialogTitle>
                <DialogDescription className="text-slate-400">
                  Cole o link do anúncio do Facebook Marketplace para adicionar ao pipeline
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="url">URL do Anúncio</Label>
                  <Input
                    id="url"
                    value={newVehicle.url}
                    onChange={(e) => setNewVehicle({ ...newVehicle, url: e.target.value })}
                    placeholder="https://www.facebook.com/marketplace/item/..."
                    className="bg-slate-800 border-slate-600 text-white"
                  />
                </div>
                
                {newVehicle.url && (
                  <Button
                    onClick={() => extractMarketplaceData(newVehicle.url)}
                    disabled={isLoading}
                    variant="outline"
                    className="w-full"
                  >
                    {isLoading ? 'Carregando...' : 'Carregar Preview'}
                  </Button>
                )}

                {previewData && (
                  <div className="bg-slate-800 rounded-lg p-4 space-y-3">
                    <h3 className="font-semibold">Preview do Anúncio</h3>
                    <div className="flex gap-4">
                      <img 
                        src={previewData.image} 
                        alt={previewData.title}
                        className="w-24 h-24 object-cover rounded"
                      />
                      <div className="flex-1">
                        <p className="font-medium">{previewData.title}</p>
                        <p className="text-green-400 font-semibold">R$ {previewData.price.toLocaleString('pt-BR')}</p>
                        <p className="text-slate-400 text-sm">{previewData.location}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select value={newVehicle.status} onValueChange={(value: any) => setNewVehicle({ ...newVehicle, status: value })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${config.color}`} />
                            {config.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="notes">Notas</Label>
                  <Textarea
                    id="notes"
                    value={newVehicle.notes}
                    onChange={(e) => setNewVehicle({ ...newVehicle, notes: e.target.value })}
                    placeholder="Adicione observações sobre este veículo..."
                    className="bg-slate-800 border-slate-600 text-white"
                    rows={3}
                  />
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleAddVehicle} className="flex-1">
                    Adicionar Veículo
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setIsAddDialogOpen(false);
                      setNewVehicle({ url: '', notes: '', status: 'conversing' });
                      setPreviewData(null);
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>

      {/* Statistics Cards */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-5 gap-4"
      >
        <GlowCard>
          <div className="text-center">
            <BarChart3 className="w-6 h-6 mx-auto mb-2 text-blue-400" />
            <p className="text-2xl font-bold text-white">{stats.total}</p>
            <p className="text-slate-400 text-sm">Total</p>
          </div>
        </GlowCard>
        
        {Object.entries(STATUS_CONFIG).map(([key, config]) => {
          const count = stats[key as keyof typeof stats];
          return (
            <GlowCard key={key}>
              <div className="text-center">
                <config.icon className={`w-6 h-6 mx-auto mb-2 ${config.color.replace('bg-', 'text-')}`} />
                <p className="text-2xl font-bold text-white">{count}</p>
                <p className="text-slate-400 text-sm">{config.label}</p>
              </div>
            </GlowCard>
          );
        })}
      </motion.div>

      {/* Vehicles List */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <GlowCard>
          <h2 className="text-lg font-semibold text-white mb-4">Veículos no Pipeline</h2>
          {vehicles.length === 0 ? (
            <div className="text-center py-8">
              <Car className="w-12 h-12 mx-auto mb-4 text-slate-500" />
              <p className="text-slate-400">Nenhum veículo adicionado ainda</p>
              <p className="text-slate-500 text-sm mt-2">Adicione veículos do Facebook Marketplace para começar</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {vehicles.map((vehicle) => (
                <Card key={vehicle.id} className="bg-slate-800/50 border-slate-700">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <img 
                        src={vehicle.image} 
                        alt={vehicle.title}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-semibold text-white">{vehicle.title}</h3>
                            <p className="text-green-400 font-medium">R$ {vehicle.price.toLocaleString('pt-BR')}</p>
                            <p className="text-slate-400 text-sm">{vehicle.location}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Select 
                              value={vehicle.status} 
                              onValueChange={(value: any) => updateVehicleStatus(vehicle.id, value)}
                            >
                              <SelectTrigger className="w-32 bg-slate-700 border-slate-600 text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-slate-700 border-slate-600">
                                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                                  <SelectItem key={key} value={key}>
                                    <div className="flex items-center gap-2">
                                      <div className={`w-2 h-2 rounded-full ${config.color}`} />
                                      {config.label}
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(vehicle.url, '_blank')}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => deleteVehicle(vehicle.id)}
                              className="text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        {vehicle.notes && (
                          <p className="text-slate-300 text-sm mt-2 bg-slate-700/50 rounded p-2">
                            {vehicle.notes}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <Badge className={`${STATUS_CONFIG[vehicle.status].color} text-white`}>
                            {STATUS_CONFIG[vehicle.status].label}
                          </Badge>
                          <span className="text-slate-500 text-xs">
                            Atualizado {new Date(vehicle.updatedAt).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </GlowCard>
      </motion.div>
    </div>
  );
}
