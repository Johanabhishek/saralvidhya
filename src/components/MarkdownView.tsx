import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

interface Props {
  content: string;
}

export default function MarkdownView({ content }: Props) {
  return (
    <div className="markdown-body markdown-view" style={{ display: 'inline-block', width: '100%' }}>
      <ReactMarkdown 
        remarkPlugins={[remarkMath]} 
        rehypePlugins={[rehypeKatex]}
        components={{
          p: ({node, ...props}) => <span style={{ display: 'inline', margin: 0 }} {...props} />,
          div: ({node, ...props}) => <div style={{ margin: 0 }} {...props} />
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
