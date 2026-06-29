import React from 'react';

export interface HighlightTextProps {
  text: string;
  highlight: string;
  className?: string;
}

/**
 * 高亮显示文本中匹配的部分
 * @param text 原始文本
 * @param highlight 要高亮的关键词
 * @param className 自定义样式类名
 */
export default function HighlightText({ text, highlight, className = '' }: HighlightTextProps) {
  // 如果没有高亮词或高亮词为空，直接返回原文本
  const trimmedHighlight = (highlight || '').trim();
  if (!trimmedHighlight) {
    return <span className={className}>{text}</span>;
  }

  // 创建正则表达式，大小写不敏感
  const regex = new RegExp(`(${escapeRegExp(trimmedHighlight)})`, 'gi');
  const parts = text.split(regex);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        // 检查当前部分是否匹配高亮词（不区分大小写）
        if (part.toLowerCase() === trimmedHighlight.toLowerCase()) {
          return (
            <mark
              key={index}
              style={{
                backgroundColor: '#fff566',
                padding: '0 2px',
                borderRadius: '2px',
                fontWeight: 500,
              }}
            >
              {part}
            </mark>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
}

/**
 * 转义正则表达式特殊字符
 */
function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

