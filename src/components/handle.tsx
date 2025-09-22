import { type Descendant, Text, Element } from "slate";

const exchangeToNode = (node: any): string => {

    if(Text.isText(node)) {
        let text = node.text;

        if(node.bold) text = `<strong>${text}</strong>`;
        if(node.italic) text = `<em>${text}</em>`;
        if(node.underline) text = `<u>${text}</u>`;
        if(node.code) text = `<code>${text}</code>`;

        const styles = [];
        
        if(node.color) styles.push(`color: ${node.color}`);
        if(node.background) styles.push(`background-color: ${node.background}`);

        if(styles.length > 0) {
            text = `<span style=${styles.join('; ')}>${text}</span>`;
        }
        return text;
    }

    if(Element.isElement(node)) {
        const childeren = node.children.map((child) => exchangeToNode(child)).join(' ');
        
        switch(node.type){
            case 'paragraph':
                return `<p>${childeren}</p>`;
            case 'heading-one':
                return `<h1>${childeren}</h1>`;
            case 'heading-two':
                return `<h2>${childeren}</h2>`;
            case 'block-quote':
                return `<blockquote>${childeren}</blockquote>`;
            case 'bulleted-list':
                return `<ul>${childeren}</ul>`;
            case 'numbered-list':
                return `<ol>${childeren}</ol>`;
            case 'list-item':
                return `<li>${childeren}</li>`;
            case 'check-list-item':
                return `<li><input type="checkbox" ${node.checked ? 'checked' : ''}/>${childeren}</li>`;
            default:
                return childeren;
        }
    }
    return '';
}

const exchangetoHTML = (nodes: Descendant[]): string => {
    return nodes.map(node => exchangeToNode(node)).join('');
}

const deserializeHtml = (html: string): Descendant[] => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const body = doc.body;
    const result: Descendant[] = [];

    const deserializeElement = (element: HTMLElement): Descendant[] => {
        console.log("🚀 ~ deserializeElement ~ element:", element)
        const children: Descendant[] = [];

        element.childNodes.forEach((node) => {
            if(node.nodeType === Node.TEXT_NODE) {
                children.push({ text: node.textContent || '' });
            }
            else if(node.nodeType === Node.ELEMENT_NODE) {
                children.push(...deserializeElement(node as HTMLElement));
            }
        });

    return result;
}
}

export { exchangetoHTML, deserializeHtml }