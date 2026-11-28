%% Range Doppler Algorithm on two simulated point targets (sample units, toy model)
% rows = azimuth (slow time, one row per pulse), columns = range (fast time)
clear all; close all; clc
Nr = 128; Na = 128;          % range samples, pulses
Tp = 32;                     % chirp length [samples]
k  = 0.8/Tp;                 % chirp rate [cycles/sample^2] -> B = 0.8 of the sampling freq.
a  = 7/48^2;                 % range curvature [samples/pulse^2]
kap = 3*pi;                  % 4*pi*dr/lambda (phase per range sample)
Lap = 96;                    % synthetic aperture [pulses]
tg = [50 64; 80 40];         % targets: [R0 (range sample), m0 (pulse)]

n = 0:Nr-1;  m = 0:Na-1;
s = zeros(Na, Nr);
for q = 1:size(tg,1)
  R0 = tg(q,1); m0 = tg(q,2);
  for mi = m
    if abs(mi-m0) > Lap/2, continue, end
    R = R0 + a*(mi-m0)^2;                    % range history
    d = n - R;
    s(mi+1,:) = s(mi+1,:) + (abs(d)<Tp/2).*exp(1j*pi*k*d.^2).*exp(-1j*kap*R);
  end
end

% 1) range compression: FFT, multiply by conj(spectrum of the chirp), IFFT
d   = [0:Nr/2-1, -Nr/2:-1];                  % reference chirp centred on sample 0
ref = (abs(d)<Tp/2).*exp(1j*pi*k*d.^2);
rc  = ifft(fft(s,[],2) .* conj(fft(ref)), [], 2);

% 2) azimuth FFT -> range-Doppler domain
RD = fft(rc, [], 1);
fa = [0:Na/2-1, -Na/2:-1]'/Na;               % Doppler [cycles/pulse]
fr = [0:Nr/2-1, -Nr/2:-1]/Nr;                % range frequency [cycles/sample]

% 3) RCMC with a phase ramp in range frequency
dR  = pi^2*fa.^2/(kap^2*a);                  % migration of each Doppler bin [samples]
RDc = ifft(fft(RD,[],2) .* exp(1j*2*pi*dR*fr), [], 2);

% 4) azimuth compression: matched filter in the Doppler domain
da   = [0:Na/2-1, -Na/2:-1]';
refa = (abs(da)<=Lap/2).*exp(-1j*kap*a*da.^2);
img  = ifft(RDc .* conj(fft(refa)), [], 1);

[~, ip] = max(abs(img(:)));  [ia, ir] = ind2sub(size(img), ip);
fprintf('brightest target at range sample %d, pulse %d\n', ir-1, ia-1)

figure
subplot(2,2,1), imagesc(real(s)),            title('raw Re\{s\}'),          xlabel('range'), ylabel('azimuth')
subplot(2,2,2), imagesc(abs(rc)),            title('range compressed'),     xlabel('range')
subplot(2,2,3), imagesc(abs(fftshift(RDc,1))), title('range-Doppler after RCMC'), xlabel('range'), ylabel('Doppler')
subplot(2,2,4), imagesc(20*log10(abs(img)/max(abs(img(:)))), [-35 0]), title('focused [dB]'), xlabel('range')
