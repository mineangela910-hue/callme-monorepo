import React, { useState, useCallback } from 'react';
import {
  Phone, MessageSquare, GitBranch, Clock, Volume2, Database,
  Plus, Trash2, Save, Play, ArrowRight, Settings, Mic,
} from 'lucide-react';

interface IVRNode {
  id: string;
  type: 'start' | 'menu' | 'play' | 'input' | 'transfer' | 'voicemail' | 'condition' | 'api' | 'tts';
  label: string;
  config: Record<string, string>;
  position: { x: number; y: number };
  connections: string[];
}

const NODE_TYPES = [
  { type: 'menu', label: 'Menu IVR', icon: GitBranch, color: 'bg-blue-500' },
  { type: 'play', label: 'Lire Audio', icon: Volume2, color: 'bg-green-500' },
  { type: 'input', label: 'Saisie DTMF', icon: Phone, color: 'bg-purple-500' },
  { type: 'transfer', label: 'Transfert', icon: ArrowRight, color: 'bg-orange-500' },
  { type: 'voicemail', label: 'Messagerie', icon: MessageSquare, color: 'bg-red-500' },
  { type: 'condition', label: 'Condition', icon: Settings, color: 'bg-yellow-500' },
  { type: 'api', label: 'Appel API', icon: Database, color: 'bg-indigo-500' },
  { type: 'tts', label: 'Synthese Vocale', icon: Mic, color: 'bg-teal-500' },
] as const;

const DEFAULT_NODES: IVRNode[] = [
  {
    id: 'start-1',
    type: 'start',
    label: 'Debut',
    config: {},
    position: { x: 50, y: 200 },
    connections: ['play-1'],
  },
  {
    id: 'play-1',
    type: 'play',
    label: 'Message d\'accueil',
    config: { audioFile: 'welcome.wav', message: 'Bienvenue chez CallMe. ' },
    position: { x: 250, y: 200 },
    connections: ['menu-1'],
  },
  {
    id: 'menu-1',
    type: 'menu',
    label: 'Menu Principal',
    config: { '1': 'Service Commercial', '2': 'Support Technique', '3': 'Comptabilite', '0': 'Operateur' },
    position: { x: 500, y: 200 },
    connections: ['transfer-1', 'transfer-2'],
  },
  {
    id: 'transfer-1',
    type: 'transfer',
    label: 'Vers Commercial',
    config: { queue: 'sales', timeout: '30' },
    position: { x: 750, y: 120 },
    connections: [],
  },
  {
    id: 'transfer-2',
    type: 'transfer',
    label: 'Vers Support',
    config: { queue: 'support', timeout: '60' },
    position: { x: 750, y: 300 },
    connections: [],
  },
];

export default function AdminIVREditorPage() {
  const [nodes, setNodes] = useState<IVRNode[]>(DEFAULT_NODES);
  const [selectedNode, setSelectedNode] = useState<IVRNode | null>(null);
  const [flowName, setFlowName] = useState('Flux Principal');

  const addNode = useCallback((type: string) => {
    const newNode: IVRNode = {
      id: `${type}-${Date.now()}`,
      type: type as IVRNode['type'],
      label: NODE_TYPES.find(n => n.type === type)?.label || type,
      config: {},
      position: { x: 300 + Math.random() * 200, y: 100 + Math.random() * 300 },
      connections: [],
    };
    setNodes(prev => [...prev, newNode]);
    setSelectedNode(newNode);
  }, []);

  const removeNode = useCallback((id: string) => {
    setNodes(prev => prev.filter(n => n.id !== id).map(n => ({
      ...n,
      connections: n.connections.filter(c => c !== id),
    })));
    if (selectedNode?.id === id) setSelectedNode(null);
  }, [selectedNode]);

  const updateNodeConfig = useCallback((id: string, key: string, value: string) => {
    setNodes(prev => prev.map(n =>
      n.id === id ? { ...n, config: { ...n.config, [key]: value } } : n
    ));
  }, []);

  const getNodeColor = (type: string) => {
    return NODE_TYPES.find(n => n.type === type)?.color || 'bg-gray-500';
  };

  const getNodeIcon = (type: string) => {
    const found = NODE_TYPES.find(n => n.type === type);
    return found ? found.icon : Phone;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Editeur de Flux IVR</h1>
          <p className="text-gray-500 text-sm mt-1">Configurez vos scenarions IVR par glisser-deposer</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="glass-button-secondary flex items-center gap-2">
            <Play size={16} /> Tester
          </button>
          <button className="glass-button flex items-center gap-2">
            <Save size={16} /> Sauvegarder
          </button>
        </div>
      </div>

      {/* Flow name */}
      <div className="glass-card p-4">
        <label className="text-sm font-medium text-gray-700">Nom du flux</label>
        <input
          type="text"
          value={flowName}
          onChange={e => setFlowName(e.target.value)}
          className="glass-input mt-1"
        />
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Node Palette */}
        <div className="col-span-2">
          <div className="glass-card p-4 space-y-2">
            <h3 className="text-sm font-bold text-gray-700 mb-3">Composants</h3>
            {NODE_TYPES.map(nt => {
              const Icon = nt.icon;
              return (
                <button
                  key={nt.type}
                  onClick={() => addNode(nt.type)}
                  className="w-full flex items-center gap-2 p-2.5 rounded-xl text-left text-sm font-medium text-gray-700 hover:bg-white/50 transition-all"
                >
                  <div className={`${nt.color} p-1.5 rounded-lg text-white`}>
                    <Icon size={14} />
                  </div>
                  {nt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Canvas */}
        <div className="col-span-7">
          <div className="glass-card p-6 min-h-[500px] relative overflow-auto">
            <div className="absolute inset-0 opacity-5" style={{
              backgroundImage: 'radial-gradient(circle, #000 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }} />
            <div className="relative space-y-3">
              {nodes.map(node => {
                const Icon = getNodeIcon(node.type);
                const isSelected = selectedNode?.id === node.id;
                return (
                  <div
                    key={node.id}
                    onClick={() => setSelectedNode(node)}
                    className={`inline-flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all mr-3 mb-3 ${
                      isSelected
                        ? 'border-primary-500 shadow-lg shadow-primary-500/20 bg-white/80'
                        : 'border-white/30 bg-white/50 hover:bg-white/70'
                    }`}
                  >
                    <div className={`${getNodeColor(node.type)} p-2 rounded-lg text-white`}>
                      <Icon size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{node.label}</p>
                      <p className="text-xs text-gray-500">{node.type}</p>
                    </div>
                    {node.connections.length > 0 && (
                      <ArrowRight size={14} className="text-gray-400 ml-2" />
                    )}
                    {node.type !== 'start' && (
                      <button
                        onClick={e => { e.stopPropagation(); removeNode(node.id); }}
                        className="text-red-400 hover:text-red-600 ml-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
              {nodes.length === 0 && (
                <div className="flex items-center justify-center h-64 text-gray-400">
                  <div className="text-center">
                    <Plus size={32} className="mx-auto mb-2" />
                    <p>Ajoutez des composants depuis le panneau de gauche</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Node Properties */}
        <div className="col-span-3">
          <div className="glass-card p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3">
              {selectedNode ? `Proprietes: ${selectedNode.label}` : 'Selectionnez un noeud'}
            </h3>
            {selectedNode ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-600">Label</label>
                  <input
                    type="text"
                    value={selectedNode.label}
                    onChange={e => {
                      const newLabel = e.target.value;
                      setNodes(prev => prev.map(n =>
                        n.id === selectedNode.id ? { ...n, label: newLabel } : n
                      ));
                      setSelectedNode(prev => prev ? { ...prev, label: newLabel } : null);
                    }}
                    className="glass-input mt-1 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600">Type</label>
                  <p className="text-sm text-gray-800 mt-1 glass-badge bg-primary-50 text-primary-700 inline-block">
                    {selectedNode.type}
                  </p>
                </div>
                <hr className="border-white/20" />
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-600">Configuration</label>
                  {Object.entries(selectedNode.config).map(([key, value]) => (
                    <div key={key}>
                      <label className="text-xs text-gray-500">{key}</label>
                      <input
                        type="text"
                        value={value}
                        onChange={e => updateNodeConfig(selectedNode.id, key, e.target.value)}
                        className="glass-input mt-0.5 text-sm"
                      />
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const key = prompt('Nom de la propriete:');
                      if (key) updateNodeConfig(selectedNode.id, key, '');
                    }}
                    className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1"
                  >
                    <Plus size={12} /> Ajouter propriete
                  </button>
                </div>
                <hr className="border-white/20" />
                <div>
                  <label className="text-xs font-medium text-gray-600">Connexions sortantes</label>
                  <p className="text-sm text-gray-600 mt-1">
                    {selectedNode.connections.length > 0
                      ? selectedNode.connections.map(c => nodes.find(n => n.id === c)?.label || c).join(', ')
                      : 'Aucune'}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600">Actions</label>
                  <div className="flex gap-2 mt-1">
                    <select
                      className="glass-input text-sm flex-1"
                      onChange={e => {
                        if (e.target.value) {
                          setNodes(prev => prev.map(n =>
                            n.id === selectedNode.id
                              ? { ...n, connections: [...n.connections, e.target.value] }
                              : n
                          ));
                          e.target.value = '';
                        }
                      }}
                      defaultValue=""
                    >
                      <option value="">Connecter a...</option>
                      {nodes.filter(n => n.id !== selectedNode.id && !selectedNode.connections.includes(n.id)).map(n => (
                        <option key={n.id} value={n.id}>{n.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400">
                Cliquez sur un noeud dans le canevas pour modifier ses proprietes.
              </p>
            )}
          </div>
          {/* Flow Stats */}
          <div className="glass-card p-4 mt-4">
            <h3 className="text-sm font-bold text-gray-700 mb-2">Statistiques du flux</h3>
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Noeuds</span>
                <span className="font-semibold">{nodes.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Connexions</span>
                <span className="font-semibold">{nodes.reduce((a, n) => a + n.connections.length, 0)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Points de sortie</span>
                <span className="font-semibold">{nodes.filter(n => n.connections.length === 0 && n.type !== 'start').length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Time Schedule */}
      <div className="glass-card p-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Clock size={18} /> Horaires d&apos;activation
        </h3>
        <div className="grid grid-cols-7 gap-3">
          {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day, i) => (
            <div key={day} className="text-center">
              <p className="text-xs font-semibold text-gray-600 mb-2">{day}</p>
              <div className={`p-3 rounded-xl ${i < 5 ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                <p className="text-xs font-mono">{i < 5 ? '08:00' : '--:--'}</p>
                <p className="text-xs font-mono">{i < 5 ? '20:00' : '--:--'}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
