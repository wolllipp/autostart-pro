package by.autostart.api.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
class WebClientController {
    @GetMapping({"/cabinet", "/cabinet/"})
    String cabinet() {
        return "forward:/index.html";
    }
}
