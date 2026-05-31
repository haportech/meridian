import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { api } from '../../utils/api';

export default function GraphView({ onNavigate }) {
  const svgRef = useRef();
  const containerRef = useRef();
  const [graphData, setGraphData] = useState({ nodes: [], edges: [] });
  const [selectedNode, setSelectedNode] = useState(null);
  const [tags, setTags] = useState([]);
  const [filterTag, setFilterTag] = useState('');
  const simRef = useRef(null);

  useEffect(() => {
    api.graph.get(filterTag).then(setGraphData);
    api.tags.list().then(setTags);
  }, [filterTag]);

  useEffect(() => {
    if (!svgRef.current || !graphData.nodes.length) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    d3.select(svgRef.current).selectAll('*').remove();
    const svg = d3.select(svgRef.current).attr('width', width).attr('height', height);
    const g = svg.append('g');

    const zoom = d3.zoom().scaleExtent([0.1, 4]).on('zoom', (event) => g.attr('transform', event.transform));
    svg.call(zoom);

    const nodes = graphData.nodes.map(n => ({ ...n }));
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    const edges = graphData.edges
      .filter(e => nodeMap.has(e.source_note_id) && nodeMap.has(e.target_note_id))
      .map(e => ({ source: e.source_note_id, target: e.target_note_id }));

    const linkedIds = new Set();
    edges.forEach(e => { linkedIds.add(e.source); linkedIds.add(e.target); });
    const orphans = nodes.filter(n => !linkedIds.has(n.id));
    const linked = nodes.filter(n => linkedIds.has(n.id));

    const maxDegree = Math.max(1, ...nodes.map(n => n.degree));
    const radiusScale = d3.scaleSqrt().domain([0, maxDegree]).range([7, 26]);

    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(edges).id(d => d.id).distance(130))
      .force('charge', d3.forceManyBody().strength(-350))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(d => radiusScale(d.degree) + 6));

    if (orphans.length > 0) {
      orphans.forEach((n, i) => {
        n.fx = width * 0.82;
        n.fy = height * 0.12 + (i * Math.min(60, (height * 0.76) / orphans.length));
      });
    }

    const link = g.append('g').selectAll('line').data(edges).join('line')
      .attr('class', 'graph-link');

    const node = g.append('g').selectAll('g').data(nodes).join('g')
      .attr('class', 'graph-node')
      .call(d3.drag()
        .on('start', (event, d) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x; d.fy = d.y;
        })
        .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y; })
        .on('end', (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.keepFixed = event.sourceEvent?.shiftKey;
          if (!d.keepFixed) { d.fx = null; d.fy = null; }
        }));

    node.append('circle')
      .attr('r', d => radiusScale(d.degree))
      .attr('fill', d => d.degree === 0 ? 'var(--text-tertiary)' : 'var(--accent-strong)');

    node.append('text')
      .text(d => d.title.length > 28 ? d.title.slice(0, 28) + '…' : d.title)
      .attr('dy', d => radiusScale(d.degree) + 14)
      .attr('text-anchor', 'middle');

    node.on('click', (event, d) => {
      event.stopPropagation();
      setSelectedNode(d);
    });

    if (orphans.length > 0) {
      g.append('text').text('Orphan Notes')
        .attr('x', width * 0.82).attr('y', 24)
        .attr('text-anchor', 'middle')
        .attr('font-size', '11px').attr('fill', 'var(--text-tertiary)')
        .attr('font-family', 'var(--font-display)')
        .attr('font-weight', 600).attr('letter-spacing', '0.05em');
    }

    simulation.on('tick', () => {
      link.attr('x1', d => d.source.x).attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    simRef.current = simulation;
    return () => simulation.stop();
  }, [graphData]);

  return (
    <div className="graph-container" ref={containerRef}>
      <svg ref={svgRef} />

      <div className="graph-filter-bar">
        <button className={`tag-pill ${!filterTag ? 'active' : ''}`} onClick={() => setFilterTag('')}>All</button>
        {tags.slice(0, 12).map(tag => (
          <button key={tag.id} className={`tag-pill ${filterTag === tag.name ? 'active' : ''}`}
            onClick={() => setFilterTag(t => t === tag.name ? '' : tag.name)}>
            #{tag.name}
          </button>
        ))}
      </div>

      <div className={`graph-side-panel ${!selectedNode ? 'hidden' : ''}`}>
        {selectedNode && (
          <div className="slide-right">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 700, letterSpacing: '-0.02em' }}>
                {selectedNode.title}
              </h2>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setSelectedNode(null)} style={{ flexShrink: 0 }}>✕</button>
            </div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
              <span className="tag-pill">{selectedNode.degree} connection{selectedNode.degree !== 1 ? 's' : ''}</span>
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => {
              onNavigate(`/note/${selectedNode.id}`);
              setSelectedNode(null);
            }}>
              Open Note →
            </button>
          </div>
        )}
      </div>

      <div className="graph-controls">
        <button className="btn btn-sm" onClick={() => {
          d3.select(svgRef.current).transition().duration(300).call(
            d3.zoom().transform, d3.zoomIdentity
          );
        }}>
          Reset View
        </button>
      </div>
    </div>
  );
}
