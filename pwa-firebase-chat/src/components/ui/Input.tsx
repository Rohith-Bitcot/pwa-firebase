import React, { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
    label,
    error,
    icon,
    className = '',
    id,
    type,
    ...props
}) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPasswordType = type === 'password';

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const inputId = id || props.name || Math.random().toString(36).substring(2, 9);
    const inputType = isPasswordType ? (showPassword ? 'text' : 'password') : type;

    return (
        <div className="w-full space-y-1.5 group">
            {label && (
                <label
                    htmlFor={inputId}
                    className="block text-sm font-medium text-black transition-colors group-focus-within:text-[var(--primary-color)]"
                >
                    {label}
                </label>
            )}
            <div className="relative transition-all duration-200">
                <input
                    id={inputId}
                    type={inputType}
                    className={`
            w-full rounded-xl border-2 bg-white px-4 py-3.5 text-black  placeholder-[var(--text-secondary)]
            transition-all duration-200 outline-none
            focus:border-[var(--primary-color)] focus:ring-4 focus:ring-[var(--primary-color)]/10
            disabled:cursor-not-allowed disabled:opacity-50
            ${icon ? 'pl-11' : ''}
            ${isPasswordType ? 'pr-11' : ''}
            ${error
                            ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger)]/10'
                            : 'border-[var(--border-color)] hover:border-[var(--text-secondary)]'
                        }
            ${className}
          `}
                    {...props}
                />
                {icon && (
                    <div className={`
            absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200
            ${error ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)] group-focus-within:text-[var(--primary-color)]'}
          `}>
                        {icon}
                    </div>
                )}
                {isPasswordType && (
                    <button
                        type="button"
                        onClick={togglePasswordVisibility}
                        className={`
                            absolute right-3.5 top-1/2 -translate-y-1/2 transition-all duration-200
                            text-[var(--text-secondary)] hover:text-black focus:outline-none flex items-center justify-center
                            ${error ? 'text-[var(--danger)]' : ''}
                        `}
                    >
                        {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                    </button>
                )}
            </div>
            {error && (
                <p className="text-sm text-[var(--danger)] animate-in slide-in-from-top-1 fade-in duration-200 font-medium">
                    {error}
                </p>
            )}
        </div>
    );
};

