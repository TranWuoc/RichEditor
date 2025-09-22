import { useEffect, useState } from "react";
import { type Descendant, Text, Element} from "slate";
import type { CustomElement, CustomText } from "../RichText/RichText";


const serializeHtml = (nodes: Descendant[]): string => {
    return nodes.map(node => serializeNode(node)).join('');
}

const serializeNode = (node: any): string => {
    
    if(Text.isText(node)) {
        let text = node.text;

        if(node.bold) text = `<strong>${text}</strong>`;
        if(node.italic) text = `<em>${text}</em>`;
        if(node.underline) text = `<u>${text}</u>`;
        if(node.code) text = `<code>${text}</code>`;
        // if(node.href) text = `<a href="${escapeHtml(node.href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;

        const styles = [];
        if(node.color) styles.push(`color: ${node.color}`);
        if(node.background) styles.push(`background-color: ${node.background}`);
        
        if(styles.length > 0) {
            text = `<span style="${styles.join('; ')}">${text}</span>`;
        }
        return text;
    }

    if (Element.isElement(node)) {
        const children = node.children.map((child: any) => serializeNode(child)).join('');

        switch(node.type) {
            case 'paragraph':
                return `<p>${children}</p>\n`;
            case 'heading-one':
                return `<h1>${children}</h1>\n`;
            case 'heading-two':
                return `<h2>${children}</h2>\n`;
            case 'block-quote':
                return `<blockquote>${children}</blockquote>\n`;
            case 'bulleted-list':
                return `<ul>${children}</ul>\n`;
            case 'numbered-list':
                return `<ol>${children}</ol>\n`;
            case 'list-item':
                return `<li>${children}</li>\n`;
            case 'check-list-item':
                return `<li><input type="checkbox" ${node.checked ? 'checked' : ''}/>${children}</li>\n`;
            default:
                return children;
        }
    }
    return '';
}

// const escapeHtml = (text: string): string => {
//     const div = document.createElement('div');
//     div.textContent = text;
//     return div.innerHTML;
// }

// const useHtmlOutput = (value: Descendant[]) => {
//     const [htmlString, setHtmlString] = useState<string>('')
//     useEffect(() => {
//         const html = serializeHtml(value)
//         setHtmlString(html)
//     }, [value])
//     return htmlString
// }

const deserializeHtml = (html: string): Descendant[] => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    console.log("🚀 ~ deserializeHtml ~ doc:", doc)

    const deserializeElement = (el: Node): Descendant[] => {
        if(el.nodeType === Node.TEXT_NODE) {
            return [{text: el.textContent || ''}];
        }
        if(el.nodeType !== Node.ELEMENT_NODE) { return []; }

        const element = el as HTMLElement;
        let children: (CustomText | CustomElement)[] = [];

        for (const child of element.childNodes) {
            const res = deserializeElement(child);
            if (Array.isArray(res)) {
                children.push(...res);
            } else if (res) {
                children.push(res as any);
            }
        }
        if(children.length === 0) {
            children.push({text: ''});
        }

        switch(element.tagName) {
            case 'P':
                return [{type: 'paragraph', children: children as CustomText[]}];
            case 'H1':
                return [{type: 'heading-one', children: children as CustomText[]}];
            case 'H2':
                return [{type: 'heading-two', children: children as CustomText[]}];
            case 'BLOCKQUOTE':
                return [{type: 'block-quote', children: children as CustomText[]}];
            case 'UL':
                return [{type: 'bulleted-list', children: children as CustomText[]}];
            case 'OL':
                return [{type: 'numbered-list', children: children as CustomText[]}];
            case 'LI':
                if(element.querySelector('input[type="checkbox"]')) {
                    const checked = (element.querySelector('input[type="checkbox"]') as HTMLInputElement).checked;

                    let textChildren: (CustomText | CustomElement)[] = [];
                    for (const child of element.childNodes) {
                        if(child.nodeType === Node.ELEMENT_NODE && (child as HTMLElement).tagName === 'INPUT' && (child as HTMLInputElement).type === 'checkbox') {
                            continue;
                    }
                        const res = deserializeElement(child);
                        if (Array.isArray(res)) {
                            textChildren.push(...res);
                        }}

                        const mergedChildren: (CustomText | CustomElement)[] = [];
                        textChildren.forEach((child) => {
                            if('text' in child) {
                                mergedChildren.push(child);
                            }})

                        if(mergedChildren.length === 0) {
                            mergedChildren.push({text: ''});
                        }
                    return [{type: 'check-list-item', checked, children: mergedChildren as CustomText[]}];
                }
                return [{type: 'list-item', children: children as CustomText[]}];
            case 'STRONG':
            case 'B':
                return [{ text: element.textContent || '', bold: true }];
            case 'EM':
            case 'I':
                return [{ text: element.textContent || '', italic: true }];
            case 'U':
                return [{ text: element.textContent || '', underline: true }];
            case 'CODE':
                return [{ text: element.textContent || '', code: true }];
            case 'A':
                const href = element.getAttribute('href');
                return [{ text: element.textContent || '', href: href || '' }];
            case 'SPAN':
                const style = element.getAttribute('style') || '';
                const textNode: CustomText = { text: element.textContent || '' };

                const colorMatch = style.match(/color:\s*([^;]+)/);
                if(colorMatch) {
                    textNode.color = colorMatch[1].trim();
                }

                const bgMatch = style.match(/background-color:\s*([^;]+)/);
                if(bgMatch) {
                    textNode.background = bgMatch[1].trim();
                }

                return [textNode];
            default:
                return [{type: 'paragraph', children: children as CustomText[]}];
        }
    };

    // Start deserialization from the body children
    const body = doc.body;
    // console.log("🚀 ~ deserializeHtml ~ body:", body)
    let result: Descendant[] = [];
    for (const child of body.childNodes) {
        const deserialized = deserializeElement(child);
        if (Array.isArray(deserialized)) {
            result.push(...deserialized);
        }
    }
    console.log("🚀 ~ deserializeHtml ~ result:", result[2])
    return result;
}
export {serializeHtml, serializeNode, deserializeHtml }