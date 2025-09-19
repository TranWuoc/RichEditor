import { useEffect, useState } from "react";
import { type Descendant, Text, Element} from "slate";


const serializeHtml = (nodes: Descendant[]): string => {
    return nodes.map(node => serializeNode(node)).join('');
}

const serializeNode = (node: any): string => {
    if(Text.isText(node)) {
        let text = escapeHtml(node.text);

        if(node.bold) text = `<strong>${text}</strong>`;
        if(node.italic) text = `<em>${text}</em>`;
        if(node.underline) text = `<u>${text}</u>`;
        if(node.code) text = `<code>${text}</code>`;

        const styles = [];
        if(node.color) styles.push(`color: ${node.color}`);
        if(node.background) styles.push(`background-color: ${node.background}`);
        console.log("🚀 ~ serializeNode ~ styles:", styles.length)
        

        if(styles.length > 0) {
            text = `<span style="${styles.join('; ')}">${text}</span>`;
        }
        return text;
    }

    if (Element.isElement(node)) {
        const childern = node.children.map((child: any) => serializeNode(child)).join('');

        switch(node.type) {
            case 'paragraph':
                return `<p>${childern}</p>`;
            case 'heading-one':
                return `<h1>${childern}</h1>`;
            case 'heading-two':
                return `<h2>${childern}</h2>`;
            case 'block-quote':
                return `<blockquote>${childern}</blockquote>`;
            case 'bulleted-list':
                return `<ul>${childern}</ul>`;
            case 'numbered-list':
                return `<ol>${childern}</ol>`;
            case 'list-item':
                return `<li>${childern}</li>`;
            case 'check-list-item':
                return `<li><input type="checkbox" ${node.checked ? 'checked' : ''} disabled/>${childern}</li>`;
            default:
                return childern;
        }
    }
    return '';
}

const escapeHtml = (text: string): string => {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

const useHtmlOutput = (value: Descendant[]) => {
    const [htmlString, setHtmlString] = useState<string>('')
    useEffect(() => {
        const html = serializeHtml(value)
        setHtmlString(html)
    }, [value])
    return htmlString
}

export { useHtmlOutput, serializeHtml, serializeNode, escapeHtml }