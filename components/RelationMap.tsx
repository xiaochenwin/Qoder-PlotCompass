
import React, { useMemo } from 'react';
import { RelationGraph, RelationNode } from '../types';

interface RelationMapProps {
  graph: RelationGraph;
}

const RelationMap: React.FC<RelationMapProps> = ({ graph }) => {
  const width = 220;
  const height = 180;
  const centerX = width / 2;
  const centerY = height / 2;

  const nodePositions = useMemo(() => {
    const positions: Record<string, { x: number; y: number }> = {};
    const protagonist = graph.nodes.find(n => n.role === 'protagonist');
    const others = graph.nodes.filter(n => n.role !== 'protagonist');

    if (protagonist) {
      positions[protagonist.id] = { x: centerX, y: centerY };
    }

    others.forEach((node, i) => {
      const angle = (i / others.length) * Math.PI * 2;
      const radius = 60;
      positions[node.id] = {
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius
      };
    });

    return positions;
  }, [graph, centerX, centerY]);

  if (graph.nodes.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-slate-600 text-[10px] italic">
        暂无人物关系数据
      </div>
    );
  }

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      {/* Edges */}
      {graph.edges.map((edge, i) => {
        const start = nodePositions[edge.source];
        const end = nodePositions[edge.target];
        if (!start || !end) return null;

        const color = edge.type === 'ally' ? '#6366f1' : edge.type === 'enemy' ? '#f43f5e' : '#94a3b8';
        const isHidden = edge.type === 'hidden';

        return (
          <g key={`edge-${i}`} className="group">
            <line
              x1={start.x} y1={start.y}
              x2={end.x} y2={end.y}
              stroke={color}
              strokeWidth={Math.max(1, edge.strength / 3)}
              strokeDasharray={isHidden ? "3,3" : "0"}
              className="opacity-40 group-hover:opacity-100 transition-opacity"
            />
            <title>{edge.description}</title>
          </g>
        );
      })}

      {/* Nodes */}
      {graph.nodes.map(node => {
        const pos = nodePositions[node.id];
        if (!pos) return null;
        const isProtagonist = node.role === 'protagonist';

        return (
          <g key={node.id} transform={`translate(${pos.x},${pos.y})`} className="group cursor-help">
            <circle
              r={isProtagonist ? 12 : 8}
              fill={isProtagonist ? '#fbbf24' : '#1e293b'}
              stroke={isProtagonist ? '#f59e0b' : '#334155'}
              strokeWidth="2"
              className={isProtagonist ? 'animate-pulse' : ''}
            />
            <text
              dy="20"
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize="8"
              fontWeight={isProtagonist ? 'bold' : 'normal'}
              className="pointer-events-none select-none"
            >
              {node.name}
            </text>
            <title>{node.description}</title>
          </g>
        );
      })}
    </svg>
  );
};

export default RelationMap;
