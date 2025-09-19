import React from "react";
import './ColorTablePicker.css';

interface ColorTablePickerProps {
    onColorSelect: (color: string) => void;
    selectedColor?: string;
    isOpen: boolean;
    onClose: () => void;
}

const colorPalette = [
  // Hàng 1 - Màu nhạt nhất (Pastel colors)
  "#FFCCCC", "#FFE5CC", "#FFFFCC", "#CCFFCC", "#CCCCFF", "#E0CCFF", "#FAD6FA",
  
  // Hàng 2 - Nhạt vừa
  "#FF9999", "#FFCC99", "#FFFF99", "#99FF99", "#9999FF", "#C799FF", "#F5B5F5",
  
  // Hàng 3 - Trung bình nhạt
  "#FF6666", "#FFB266", "#FFFF66", "#66FF66", "#6666FF", "#AD66FF", "#F194F1",
  
  // Hàng 4 - Trung bình
  "#FF3333", "#FF9933", "#FFFF33", "#33FF33", "#3333FF", "#944DFF", "#EC73EC",
  
  // Hàng 5 - Màu gốc (Standard colors)
  "#FF0000", "#FFA500", "#FFFF00", "#008000", "#0000FF", "#4B0082", "#EE82EE",
  
  // Hàng 6 - Trung bình đậm
  "#CC0000", "#CC8400", "#CCCC00", "#006600", "#0000CC", "#3D006B", "#CC66CC",
  
  // Hàng 7 - Đậm vừa
  "#990000", "#996300", "#999900", "#004D00", "#000099", "#2E0052", "#993399",
  
  // Hàng 8 - Màu đậm nhất (Dark colors)
  "#660000", "#664200", "#666600", "#003300", "#000066", "#20003A", "#660066"
]

function ColorTablePicker({onColorSelect, selectedColor, isOpen, onClose}: ColorTablePickerProps) {


    if (!isOpen) return null;
    
    const handleColorClick = (color: string) => {
        onColorSelect(color);
        onClose();
    }

    return ( 
    <div className="color-picker-overlay" >
       
        <div className="color-grid">
          {colorPalette.map((color, index) => (
            <div
              key={index}
              className={`color-cell ${selectedColor === color ? 'selected' : ''}`}
              style={{ backgroundColor: color }}
              onClick={() => handleColorClick(color)}
              title={color}
            >
            </div>
          ))}
        </div>
        
        <div className="color-picker-footer">
          <button 
            className="remove-color-btn"
            onClick={() => handleColorClick('')}
          >
            Remove Color
          </button>
        
      </div>
    </div> 
    );
}

export default ColorTablePicker;